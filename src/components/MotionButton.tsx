import {
  useCallback,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
} from 'react';
import { motion, type HTMLMotionProps } from 'motion/react';

interface RippleItem {
  id: number;
  x: number;
  y: number;
  size: number;
}

interface MotionButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  children: ReactNode;
  rippleColor?: string;
  withSheen?: boolean;
}

export function MotionButton({
  children,
  className = '',
  onClick,
  rippleColor = 'rgba(255, 255, 255, 0.35)',
  withSheen = false,
  disabled,
  type = 'button',
  ...rest
}: MotionButtonProps) {
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const [ripples, setRipples] = useState<RippleItem[]>([]);

  const handleClick = useCallback(
    (e: MouseEvent<HTMLButtonElement>) => {
      if (disabled) return;
      const el = buttonRef.current;
      if (el) {
        const rect = el.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height) * 1.6;
        const x =
          e.clientX && e.clientX > 0
            ? e.clientX - rect.left - size / 2
            : rect.width / 2 - size / 2;
        const y =
          e.clientY && e.clientY > 0
            ? e.clientY - rect.top - size / 2
            : rect.height / 2 - size / 2;
        const id = Date.now() + Math.random();
        setRipples((prev) => [...prev.slice(-3), { id, x, y, size }]);
        window.setTimeout(() => {
          setRipples((prev) => prev.filter((item) => item.id !== id));
        }, 520);
      }
      onClick?.(e);
    },
    [disabled, onClick],
  );

  const hasPositionClass = /\b(absolute|fixed|sticky|static)\b/.test(className);

  return (
    <motion.button
      ref={buttonRef}
      type={type}
      disabled={disabled}
      onClick={handleClick}
      whileHover={disabled ? undefined : { y: -1 }}
      whileTap={disabled ? undefined : { scale: 0.94 }}
      transition={{ type: 'spring', stiffness: 460, damping: 28 }}
      className={`${hasPositionClass ? '' : 'relative '}overflow-hidden ${className}`}
      {...rest}
    >
      {withSheen && !disabled && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-full"
        />
      )}
      {ripples.map((ripple) => (
        <motion.span
          key={ripple.id}
          aria-hidden="true"
          initial={{ scale: 0, opacity: 0.65 }}
          animate={{ scale: 1, opacity: 0 }}
          transition={{ duration: 0.48, ease: [0.16, 1, 0.3, 1] }}
          style={{
            left: ripple.x,
            top: ripple.y,
            width: ripple.size,
            height: ripple.size,
            backgroundColor: rippleColor,
          }}
          className="pointer-events-none absolute rounded-full"
        />
      ))}
      <span className="relative z-10 inline-flex items-center justify-center gap-1.5">
        {children}
      </span>
    </motion.button>
  );
}
