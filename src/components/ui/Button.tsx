interface Props {
    className?: string
    children?: React.ReactNode
    onClick?: () => void
    disabled?: boolean
}

const Button = ({ className, children, onClick, disabled }: Props) => {
    return (
        <button className={`${className} btn ${disabled && 'btn-disabled'}`} onClick={onClick}>{children}</button>
    )
}

export default Button