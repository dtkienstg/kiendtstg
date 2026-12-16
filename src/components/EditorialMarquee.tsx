import { useRef } from 'react';
import { motion, useScroll, useSpring, useTransform } from 'motion/react';

interface EditorialMarqueeProps {
  phrases: string[];
  canEdit: boolean;
  onEditMarquee: () => void;
}

export function EditorialMarquee({
  phrases,
  canEdit,
  onEditMarquee,
}: EditorialMarqueeProps) {
  const repeated = [...phrases, ...phrases];
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  });
  const smoothScroll = useSpring(scrollYProgress, {
    stiffness: 150,
    damping: 26,
    restDelta: 0.001,
  });
  const scrollDriftX = useTransform(smoothScroll, [0, 1], [64, -64]);

  return (
    <div
      ref={containerRef}
      data-testid="editorial-marquee"
      onDoubleClick={canEdit ? onEditMarquee : undefined}
      title={canEdit ? 'Nhấp đúp để chỉnh sửa chữ chạy' : undefined}
      className={`relative border-b border-white/10 bg-[#000000] py-2.5 overflow-hidden select-none ${
        canEdit ? 'cursor-text' : ''
      }`}
    >
      <motion.div aria-hidden="true" style={{ x: scrollDriftX }}>
        <motion.div
          className="flex items-center gap-8 whitespace-nowrap w-max"
          animate={{ x: ['0%', '-50%'] }}
          transition={{
            duration: 30,
            repeat: Infinity,
            ease: 'linear',
          }}
        >
          {repeated.map((phrase, index) => (
            <span
              key={`${phrase}-${index}`}
              className="inline-flex items-center gap-8 text-[11px] font-display font-medium uppercase tracking-[0.16em] text-slate-300"
            >
              <span>{phrase}</span>
              <span className="text-[#38BDF8]/80">✦</span>
            </span>
          ))}
        </motion.div>
      </motion.div>
    </div>
  );
}
