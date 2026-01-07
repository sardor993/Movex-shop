'use client';

import { FormEvent, useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';

interface Product {
  _id: string;
  name: string;
  price: number;
}

function CheckoutContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [cart, setCart] = useState<{ [key: string]: number }>({});
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');

  useEffect(() => {
    const name = searchParams.get('name');
    const phone = searchParams.get('phone');
    const cartData = searchParams.get('cart');

    if (name) setCustomerName(decodeURIComponent(name));
    if (phone) setCustomerPhone(decodeURIComponent(phone));
    if (cartData) {
      try {
        setCart(JSON.parse(decodeURIComponent(cartData)));
      } catch (e) {
        console.error('Cart parsing xato:', e);
      }
    }

    const fetchProducts = async () => {
      try {
        const res = await fetch('/api/products');
        if (res.ok) {
          const data = await res.json();
          setProducts(data);
        }
      } catch (error) {
        console.error('Mahsulotlarni olishda xato:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, [searchParams]);

  const getTotalPrice = () => {
    return products
      .filter((p) => cart[p._id])
      .reduce((total, p) => total + p.price * (cart[p._id] || 0), 0);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    const orderItems = products
      .filter((p) => cart[p._id])
      .map((p) => ({
        productId: p._id,
        productName: p.name,
        price: p.price,
        quantity: cart[p._id],
      }));

    if (orderItems.length === 0) {
      alert('Savatda mahsulot yo\'q!');
      setSubmitting(false);
      return;
    }

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          customerName,
          customerPhone,
          email: customerEmail,
          items: orderItems,
          totalPrice: getTotalPrice(),
          status: 'pending',
        }),
      });

      if (res.ok) {
        const order = await res.json();
        alert(`Buyurtma muvaffaqiyatli yaratildi!\nBuyurtma ID: ${order._id}`);
        router.push('/');
      } else {
        alert('Buyurtma yaratishda xato!');
      }
    } catch (error) {
      console.error('Xato:', error);
      alert('Buyurtma yaratishda xato!');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-r from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
          <p className="mt-4 text-gray-600">Yuklanyapti...</p>
        </div>
      </div>
    );
  }

  const cartItems = products.filter((p) => cart[p._id]);

  return (
      <div className="min-h-screen bg-gradient-to-r from-blue-50 to-indigo-100 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold text-gray-800 mb-8">Buyurtma Tasdiqini</h1>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Order Items */}
          <div className="bg-white rounded-lg shadow-xl p-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Savatdagi Mahsulotlar</h2>
            {cartItems.length === 0 ? (
              <p className="text-gray-600 text-center py-8">Savatda mahsulot yo\'q</p>
            ) : (
              <div className="space-y-4">
                {cartItems.map((product) => (
                  <div
                    key={product._id}
                    className="flex justify-between items-center p-4 bg-gray-50 rounded-lg border border-gray-200"
                  >
                    <div>
                      <h3 className="font-semibold text-gray-800">{product.name}</h3>
                      <p className="text-sm text-gray-600">
                        {cart[product._id]} x {product.price.toLocaleString('uz-UZ')} so'm
                      </p>
                    </div>
                    <p className="font-bold text-indigo-600">
                      {(product.price * cart[product._id]).toLocaleString('uz-UZ')} so'm
                    </p>
                  </div>
                ))}

                <div className="border-t-2 border-gray-200 pt-4 mt-6">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-gray-700">Oraliq summa:</span>
                    <span className="font-semibold text-gray-800">
                      {getTotalPrice().toLocaleString('uz-UZ')} so'm
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-xl">
                    <span className="font-bold text-gray-800">Jami:</span>
                    <span className="font-bold text-green-500">
                      {getTotalPrice().toLocaleString('uz-UZ')} so'm
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Customer Form */}
          <div className="bg-white rounded-lg shadow-xl p-8">
            <h2 className="text-2xl font-bold text-gray-800 mb-6">Buyurtma Detalları</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-gray-700 font-semibold mb-2">Ism</label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-gray-100 text-gray-900 font-semibold"
                  disabled
                />
              </div>

              <div>
                <label className="block text-gray-700 font-semibold mb-2">Telefon Raqam</label>
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  required
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-gray-100 text-gray-900 font-semibold"
                  disabled
                />
              </div>

              <div>
                <label className="block text-gray-700 font-semibold mb-2">Email (ixtiyoriy)</label>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-900 placeholder-gray-500"
                />
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-6">
                <p className="text-sm text-gray-700">
                  <strong>Eslatma:</strong> Buyurtmani tasdiqlab yuborganimizdan so'ng, 
                  siz bilan telefon orqali aloqa qilamiz va to'lovni kelishamiz!
                </p>
              </div>

              <button
                type="submit"
                disabled={submitting || cartItems.length === 0}
                className="w-full bg-green-500 hover:bg-green-600 disabled:bg-gray-400 text-white font-bold py-3 rounded-lg mt-8 transition duration-200"
              >
                {submitting ? 'Yuborilmoqda...' : 'Buyurtmani Tasdiqlash'}
              </button>

              <Link
                href="/products"
                className="w-full bg-gray-500 hover:bg-gray-600 text-white font-bold py-3 rounded-lg text-center block transition duration-200"
              >
                ← Savatga qaytish
              </Link>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><div>Yuklanyapti...</div></div>}>
      <CheckoutContent />
    </Suspense>
  );
}
