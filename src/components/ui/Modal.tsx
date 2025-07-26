interface ModalProps {
    className?: string
    children: React.ReactNode
    openModal?: boolean
    setOpenModal: React.Dispatch<React.SetStateAction<boolean>>
}

const Modal = ({ className, children, openModal, setOpenModal }: ModalProps) => {
    return (
        <div id="addRuleForm" className={`fixed inset-0 bg-gray-100/50 bg flex items-center justify-center z-10 transition-opacity duration-300 ${openModal ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} onClick={(e) => {
            if (e.target === e.currentTarget) {
                setOpenModal(false)
            }
        }}>
            <div className={`${className} p-4 border border-gray-300 bg-white rounded-lg flex flex-col gap-2 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[400px] shadow-lg z-20`}>
                {children}
            </div>
        </div>
    )
}

export default Modal