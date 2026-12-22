import { useEffect, useRef, useState } from "react";

import { MetricCard } from "@/components/marketing/MetricCard";
import { StatItemConfig } from "@/types/public-page.type";

interface StatItemProps {
  config: StatItemConfig;
  started: boolean;
}

interface StatsSectionProps {
  stats: StatItemConfig[];
  isError?: boolean;
}

function useCounter(target: number, duration = 1800, start = false): number {
  const [val, setVal] = useState(0);

  useEffect(() => {
    if (!start) return;

    let frame = 0;
    const total = Math.ceil(duration / 16);
    const step = target / total;

    const timer = setInterval(() => {
      frame += 1;
      setVal(Math.min(Math.round(step * frame), target));
      if (frame >= total) clearInterval(timer);
    }, 16);

    return () => clearInterval(timer);
  }, [start, target, duration]);

  return val;
}

function StatItem({ config, started }: StatItemProps) {
  const count = useCounter(config.value ?? 0, 1600, started && config.value !== undefined);

  return (
    <MetricCard
      value={config.value === undefined ? "—" : count.toLocaleString("vi-VN")}
      label={config.label}
      valueClassName="text-white text-[28px] font-black tabular-nums md:text-[34px]"
      labelClassName="text-white/85"
    />
  );
}

export default function StatsSection({ stats, isError }: StatsSectionProps) {
  const [visible, setVisible] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
        }
      },
      { threshold: 0.3 },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="bg-primary px-6 py-4">
      <div
        ref={ref}
        className="mx-auto grid max-w-7xl grid-cols-1 gap-2 sm:grid-cols-3"
      >
        {stats.map((item) => (
          <StatItem key={item.label} config={item} started={visible} />
        ))}
      </div>
      {isError ? (
        <p role="status" className="mt-2 text-center text-sm text-white/85">
          Chưa tải được số liệu. Bạn tải lại trang sau ít phút nhé.
        </p>
      ) : null}
    </section>
  );
}
