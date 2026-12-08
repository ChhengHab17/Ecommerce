import { formatPrice } from '../../../utils/formatPrice';
import type { Order } from '../../../../hooks/useMyOrders';

const OrderCard = ({ order }: { order: Order }) => (
  <div className="p-6 bg-white shadow rounded-lg">
    <div className="flex flex-wrap items-start justify-between gap-2 mb-4">
      <div>
        <p className="font-semibold">Order #{order.id.slice(-8).toUpperCase()}</p>
        <p className="text-sm text-gray-500">
          {new Date(order.createdAt).toLocaleString()} · Payment ref {order.paymentRef}
        </p>
      </div>
      <span className="text-xs font-semibold px-3 py-1 rounded-full bg-green-100 text-green-700">
        {order.status}
      </span>
    </div>
    <ul className="divide-y divide-gray-100 mb-3">
      {order.items.map((item) => (
        <li key={item.productId} className="flex justify-between py-2 text-sm">
          <span>
            {item.name} × {item.quantity}
          </span>
          <span>{formatPrice(item.price * item.quantity)}</span>
        </li>
      ))}
    </ul>
    <div className="flex justify-between font-semibold border-t border-gray-200 pt-3">
      <span>Total</span>
      <span>{formatPrice(order.total)}</span>
    </div>
  </div>
);

export default OrderCard;
