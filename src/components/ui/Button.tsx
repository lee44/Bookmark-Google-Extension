import type { LucideIcon } from 'lucide-react'

interface Props {
    className?: string
    children?: React.ReactNode
    onClick?: () => void
    disabled?: boolean
    icon?: LucideIcon
    iconClassName?: string
    type?: 'button' | 'submit' | 'reset'
}

const Button = ({ className, children, onClick, disabled, icon: Icon, iconClassName, type = 'button' }: Props) => {
    return (
        <button type={type} className={`${className} btn ${disabled && 'btn-disabled'}`} onClick={onClick}>
            {Icon && <Icon size={16} className={`shrink-0 ${iconClassName ?? ''}`} style={{ flexShrink: 0, width: 20, height: 20 }} />}
            {children}
        </button>
    )
}

export default Button
