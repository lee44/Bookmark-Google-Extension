import React from "react";

interface ModalProps {
    className?: string
    children: React.ReactNode
    openModal?: boolean
    setOpenModal: React.Dispatch<React.SetStateAction<boolean>>
}

const Modal = ({ className, children, openModal, setOpenModal }: ModalProps) => {
    // We use a ref to track if the click actually started on the backdrop
    const clickStartedOnBackdrop = React.useRef(false);

    const handleMouseDown = (e: React.MouseEvent) => {
        // If the user clicks the gray area, mark it as a potential close
        clickStartedOnBackdrop.current = e.target === e.currentTarget;
    };

    const handleMouseUp = (e: React.MouseEvent) => {
        // Only close if the click started AND ended on the backdrop
        if (clickStartedOnBackdrop.current && e.target === e.currentTarget) {
            setOpenModal(false);
        }
        clickStartedOnBackdrop.current = false;
    };

    return (
        <div
            id="addRuleForm"
            className={`fixed inset-0 bg-base-300/50 flex items-center justify-center z-10 transition-opacity duration-200 ${openModal ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
            onMouseDown={handleMouseDown}
            onMouseUp={handleMouseUp}
        >
            <div className={`${className} p-4 border border-base-300 bg-base-100 text-base-content rounded-lg flex flex-col gap-2 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[400px] shadow-lg z-20`}>
                {children}
            </div>
        </div>
    );
};

export default Modal
