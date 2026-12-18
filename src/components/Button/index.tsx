import { ButtonHTMLAttributes, useRef } from 'react'
import { gsap } from 'gsap'
import styles from './Button.module.css'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary'
}

function Button({
  children,
  variant = 'primary',
  onClick,
  ...props
}: ButtonProps) {
  const buttonRef = useRef<HTMLButtonElement>(null)

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (buttonRef.current) {
      gsap.to(buttonRef.current, {
        scale: 0.95,
        duration: 0.1,
        yoyo: true,
        repeat: 1,
      })
    }
    onClick?.(e)
  }

  return (
    <button
      ref={buttonRef}
      className={`${styles.button} ${styles[variant]}`}
      onClick={handleClick}
      {...props}
    >
      {children}
    </button>
  )
}

export default Button
