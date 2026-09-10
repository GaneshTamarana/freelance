import React from 'react';
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Info, CheckCircle, Loader2 } from 'lucide-react';

interface ConfirmationModalProps {
    isOpen: boolean;
    onConfirm: () => void;
    onCancel: () => void;
    title: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    type?: 'danger' | 'warning' | 'info' | 'success';
    isLoading?: boolean;
}

const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
    isOpen,
    onConfirm,
    onCancel,
    title,
    message,
    confirmLabel = 'Confirm',
    cancelLabel = 'Cancel',
    type = 'info',
    isLoading = false,
}) => {
    const getIcon = () => {
        switch (type) {
            case 'danger':
                return <AlertTriangle className="h-5 w-5 text-red-600" aria-hidden="true" />;
            case 'warning':
                return <AlertTriangle className="h-5 w-5 text-amber-600" aria-hidden="true" />;
            case 'success':
                return <CheckCircle className="h-5 w-5 text-green-600" aria-hidden="true" />;
            case 'info':
            default:
                return <Info className="h-5 w-5 text-blue-600" aria-hidden="true" />;
        }
    };

    const getButtonVariant = () => {
        switch (type) {
            case 'danger': return 'destructive';
            case 'warning': return 'secondary';
            case 'success': return 'default';
            default: return 'default';
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && !isLoading && onCancel()}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader className="flex flex-col gap-2">
                    <div className="flex items-center gap-3">
                        <div className={`shrink-0 flex items-center justify-center w-10 h-10 rounded-full ${type === 'danger' ? 'bg-red-100 dark:bg-red-900/30' :
                            type === 'warning' ? 'bg-amber-100 dark:bg-amber-900/30' :
                                type === 'success' ? 'bg-green-100 dark:bg-green-900/30' : 'bg-blue-100 dark:bg-blue-900/30'
                            }`}>
                            {getIcon()}
                        </div>
                        <DialogTitle className="text-xl">{title}</DialogTitle>
                    </div>
                    <DialogDescription className="pt-2 break-all">
                        {message}
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter className="gap-3 sm:gap-3 mt-4">
                    <Button variant="outline" onClick={onCancel} disabled={isLoading} className="cursor-pointer">
                        {cancelLabel}
                    </Button>
                    <Button
                        variant={getButtonVariant()}
                        onClick={onConfirm}
                        disabled={isLoading}
                        className="gap-2 cursor-pointer"
                    >
                        {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
                        {confirmLabel}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
};

export default ConfirmationModal;
