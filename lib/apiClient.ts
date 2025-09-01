export type Options = {
  method?: "GET" | "HEAD" | "POST" | "PUT" | "DELETE" | "PATCH";
  token?: string;
  formData?: Record<string, unknown>;
  multipart?: boolean;
  customHeaders?: Record<string, string>;
  tags?: string[];
  revalidate?: number;
};

class ApiClient {
  private static instance: ApiClient;
  private baseUrl: string;
  private token: string | null = null;

  private constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  public static getInstance(): ApiClient {
    if (!ApiClient.instance) {
      ApiClient.instance = new ApiClient("");
    }
    return ApiClient.instance;
  }

  public setToken(token: string | null) {
    this.token = token;
  }

  private buildHeaders(
    options?: Options,
    isFormData = false
  ): Record<string, string> {
    const headers: Record<string, string> = {
      ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
      ...(options?.token ? { Authorization: `Bearer ${options.token}` } : {}),
      ...options?.customHeaders,
    };
    if (!isFormData && options?.formData && !options.multipart) {
      headers["Content-Type"] = "application/json";
    }
    return headers;
  }

  private buildBody(options?: Options): BodyInit | null {
    if (!options?.formData) return null;
    if (options.multipart) {
      const fd = new FormData();
      for (const key in options.formData) {
        const val = options.formData[key];
        // eslint-disable-next-line @typescript-eslint/no-unused-expressions
        Array.isArray(val)
          ? val.forEach((v) => fd.append(key, v))
          : fd.append(key, val);
      }
      return fd;
    }
    return JSON.stringify(options.formData);
  }

  private async request<T>(endpoint: string, options?: Options): Promise<T> {
    const body = this.buildBody(options);
    const isFormData = body instanceof FormData;

    const fetchOptions: RequestInit & {
      next?: { revalidate?: number; tags?: string[] };
    } = {
      method: options?.method || "GET",
      headers: this.buildHeaders(options, isFormData),
      credentials: "include",
    };

    if (body && options?.method && !["GET", "HEAD"].includes(options.method)) {
      fetchOptions.body = body;
    }

    const nextOptions = {
      ...(options?.revalidate !== undefined && {
        revalidate: options.revalidate,
      }),
      ...(options?.tags?.length && { tags: options.tags }),
    };
    if (Object.keys(nextOptions).length > 0) fetchOptions.next = nextOptions;

    const res = await fetch(`${this.baseUrl}${endpoint}`, fetchOptions);
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(
        err.message || `Request failed with status ${res.status}`
      );
    }
    return res.json() as Promise<T>;
  }

  public get<T>(endpoint: string, options?: Omit<Options, "method">) {
    return this.request<T>(endpoint, { ...options, method: "GET" });
  }
}

const api = ApiClient.getInstance();
export default api;
