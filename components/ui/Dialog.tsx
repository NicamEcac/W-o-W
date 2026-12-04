import React from 'react';
import { Modal } from './Modal';
import { Button } from './Button';
import { PrimaryButton } from './PrimaryButton';
import { AlertTriangle, Info, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm?: () => void;
  title: string;
  description: string;
  type?: 'info' | 'warning' | 'danger' | 'success';
  confirmLabel?: string;
  cancelLabel?: string;
  isLoading?: boolean;
}

export const Dialog: React.FC<DialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  type = 'info',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  isLoading = false,
}) => {
  const iconConfig = {
    info: {
      icon: <Info className="w-6 h-6 text-[#A1A1AA]" />,
      bg: 'bg-white/5 border-white/10',
    },
    warning: {
      icon: <AlertTriangle className="w-6 h-6 text-[#F59E0B]" />,
      bg: 'bg-[#F59E0B]/10 border-[#F59E0B]/30',
    },
    danger: {
      icon: <AlertTriangle className="w-6 h-6 text-[#E63946]" />,
      bg: 'bg-[#7F1D1D]/20 border-[#C1121F]/40',
    },
    success: {
      icon: <CheckCircle2 className="w-6 h-6 text-[#10B981]" />,
      bg: 'bg-[#10B981]/10 border-[#10B981]/30',
    },
  }[type];

  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidth="sm" showCloseButton={false}>
      <div className="flex flex-col items-center text-center">
        <div
          className={cn(
            'w-12 h-12 flex items-center justify-center border mb-4 rotate-45 [&>*]:-rotate-45',
            iconConfig.bg
          )}
        >
          {iconConfig.icon}
        </div>

        <h3 className="font-impact text-3xl leading-none text-white uppercase mb-3 mt-2">
          {title}
        </h3>

        <p className="text-sm text-[#A1A1AA] leading-relaxed mb-6 max-w-xs">
          {description}
        </p>

        <div className="flex items-center gap-3 w-full justify-center">
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={isLoading}
            className="flex-1"
          >
            {cancelLabel}
          </Button>

          {onConfirm && (
            type === 'danger' ? (
              <Button
                variant="danger"
                onClick={onConfirm}
                isLoading={isLoading}
                className="flex-1"
              >
                {confirmLabel}
              </Button>
            ) : (
              <PrimaryButton
                onClick={onConfirm}
                isLoading={isLoading}
                className="flex-1"
              >
                {confirmLabel}
              </PrimaryButton>
            )
          )}
        </div>
      </div>
    </Modal>
  );
};
