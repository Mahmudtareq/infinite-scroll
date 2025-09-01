import { useEffect, useRef, useState } from "react";

export function useIntersection<T extends HTMLElement>(
  options?: IntersectionObserverInit
) {
  const ref = useRef<T | null>(null);
  const [isIntersecting, setIntersecting] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([entry]) => {
      setIntersecting(entry.isIntersecting);
    }, options);
    obs.observe(el);
    return () => obs.unobserve(el);
  }, [options]);

  return { ref, isIntersecting } as const;
}
