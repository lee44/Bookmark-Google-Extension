import React from 'react';

interface StatusMessageProps {
    message: string;
    type: 'success' | 'error';
}

const StatusMessage: React.FC<StatusMessageProps> = ({ message, type }) => {
    return (
        <div className={`font-semibold ${type === 'success' ? 'text-green-500' : 'text-red-500'}`}>
            {message}
        </div>
    );
};

export default StatusMessage;