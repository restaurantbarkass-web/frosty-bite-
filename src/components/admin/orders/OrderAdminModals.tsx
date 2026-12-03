import React, { Suspense } from 'react';
import { AnimatePresence } from 'motion/react';
import { Order } from '../../../types';
import { AdminCancellationSuccessModal } from '../AdminCancellationSuccessModal';
import { AdminDeliverySuccessModal } from '../AdminDeliverySuccessModal';
import { AdminConfirmationSuccessModal } from '../AdminConfirmationSuccessModal';
import { AdminReadyPickupSuccessModal } from '../AdminReadyPickupSuccessModal';
import { AdminCollectedSuccessModal } from '../AdminCollectedSuccessModal';

const KOTPrint = React.lazy(() => import('../KOTPrint').then((m) => ({ default: m.KOTPrint })));

interface OrderAdminModalsProps {
  printingOrder: Order | null;
  onClosePrinting: () => void;
  cancelledOrderForWhatsApp: { order: Order; reason?: string } | null;
  onCloseCancelled: () => void;
  deliveredOrderForWhatsApp: Order | null;
  onCloseDelivered: () => void;
  confirmedOrderForWhatsApp: Order | null;
  onCloseConfirmed: () => void;
  readyPickupOrderForWhatsApp: Order | null;
  onCloseReadyPickup: () => void;
  collectedOrderForWhatsApp: Order | null;
  onCloseCollected: () => void;
}

export const OrderAdminModals: React.FC<OrderAdminModalsProps> = ({
  printingOrder,
  onClosePrinting,
  cancelledOrderForWhatsApp,
  onCloseCancelled,
  deliveredOrderForWhatsApp,
  onCloseDelivered,
  confirmedOrderForWhatsApp,
  onCloseConfirmed,
  readyPickupOrderForWhatsApp,
  onCloseReadyPickup,
  collectedOrderForWhatsApp,
  onCloseCollected,
}) => (
  <>
    <AnimatePresence>
      {printingOrder && (
        <Suspense fallback={null}>
          <KOTPrint order={printingOrder} onClose={onClosePrinting} />
        </Suspense>
      )}
    </AnimatePresence>

    <AdminCancellationSuccessModal
      isOpen={!!cancelledOrderForWhatsApp}
      onClose={onCloseCancelled}
      order={cancelledOrderForWhatsApp?.order || null}
      cancellationReason={cancelledOrderForWhatsApp?.reason}
    />

    <AdminDeliverySuccessModal
      isOpen={!!deliveredOrderForWhatsApp}
      onClose={onCloseDelivered}
      order={deliveredOrderForWhatsApp}
    />

    <AdminConfirmationSuccessModal
      isOpen={!!confirmedOrderForWhatsApp}
      onClose={onCloseConfirmed}
      order={confirmedOrderForWhatsApp}
    />

    <AdminReadyPickupSuccessModal
      isOpen={!!readyPickupOrderForWhatsApp}
      onClose={onCloseReadyPickup}
      order={readyPickupOrderForWhatsApp}
    />

    <AdminCollectedSuccessModal
      isOpen={!!collectedOrderForWhatsApp}
      onClose={onCloseCollected}
      order={collectedOrderForWhatsApp}
    />
  </>
);
