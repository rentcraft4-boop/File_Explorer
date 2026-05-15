import type { ButtonHTMLAttributes, PropsWithChildren } from 'react'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'solid' | 'outline' | 'danger'
}

function Button({ children, variant = 'solid', className = '', ...props }: PropsWithChildren<ButtonProps>) {
  const classes = ['btn', `btn-${variant}`, className].filter(Boolean).join(' ')
  const buttonType = props.type ?? 'button'

  return (
    <button type={buttonType} className={classes} {...props}>
      {children}
    </button>
  )
}

export default Button
