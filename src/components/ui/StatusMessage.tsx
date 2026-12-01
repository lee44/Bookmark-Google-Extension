import React from 'react';

interface StatusMessageProps {
    showStatusMessage: boolean;
    message: string;
    type: 'success' | 'error';
}

const StatusMessage: React.FC<StatusMessageProps> = ({ showStatusMessage, message, type }) => {
    return (
        <div role="alert" className={`${type === 'success' ? 'alert-success' : 'alert-error'} alert absolute top-2 left-[calc(50%-75px)] gap-2 ${showStatusMessage ? 'opacity-100' : 'opacity-0'} transition-all duration-200`}>
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 shrink-0 stroke-current" fill="none" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{message}</span>
        </div>
    );
};

export default StatusMessage;
