<?php

namespace App\Features\Payment;

use App\Features\Order\Order;
use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class PaymentController extends Controller
{
    /**
     * Process payment for an order.
     *
     * Flow: pending_payment -> [pay] -> dikemas -> [ship] -> dikirim -> [complete] -> selesai
     */
    public function pay(Request $request, int $orderId): JsonResponse
    {
        $validated = $request->validate([
            'payment_method' => 'required|in:transfer,cod,e_wallet',
            'notes' => 'nullable|string|max:255',
        ]);

        $userId = $request->user()->id;

        $result = DB::transaction(function () use ($userId, $orderId, $validated) {
            $order = Order::with('payment')
                ->where('user_id', $userId)
                ->lockForUpdate()
                ->find($orderId);

            if (! $order) {
                return ['error' => 'Order not found', 'code' => 404];
            }

            if ($order->status !== Order::STATUS_PENDING_PAYMENT) {
                return ['error' => 'Order is not in pending payment state', 'code' => 422];
            }

            if ($order->payment && $order->payment->payment_status === Payment::STATUS_PAID) {
                return ['error' => 'Order already paid', 'code' => 422];
            }

            $paidAt = now();

            $payment = Payment::create([
                'order_id' => $order->id,
                'user_id' => $userId,
                'payment_method' => $validated['payment_method'],
                'payment_status' => Payment::STATUS_PAID,
                'amount' => $order->total_amount,
                'transaction_id' => 'TXN-'.strtoupper(Str::random(12)),
                'notes' => $validated['notes'] ?? null,
                'paid_at' => $paidAt,
            ]);

            $order->update([
                'status' => Order::STATUS_DIKEMAS,
                'paid_at' => $paidAt,
            ]);

            $order->load(['items', 'payment']);

            return ['order' => $order, 'payment' => $payment];
        });

        if (isset($result['error'])) {
            return $this->sendError($result['error'], $result['code']);
        }

        $order = $result['order'];
        $payment = $result['payment'];

        return $this->sendResponse([
            'order' => [
                'id' => $order->id,
                'order_number' => $order->order_number,
                'status' => $order->status,
                'status_label' => $order->status_label,
                'total_amount' => $order->total_amount,
                'paid_at' => $order->paid_at?->toIso8601String(),
                'shipped_at' => $order->shipped_at?->toIso8601String(),
            ],
            'payment' => new PaymentResource($payment),
        ], 'Payment successful. Pembayaran berhasil. Pesanan Anda sedang dikemas.');
    }

    /**
     * Get payment details for an order.
     */
    public function show(Request $request, int $orderId): JsonResponse
    {
        $order = Order::where('user_id', $request->user()->id)->find($orderId);

        if (! $order) {
            return $this->sendError('Order not found', 404);
        }

        $payment = $order->payment;

        if (! $payment) {
            return $this->sendError('No payment found for this order', 404);
        }

        return $this->sendResponse(new PaymentResource($payment), 'Payment fetched successfully');
    }
}
