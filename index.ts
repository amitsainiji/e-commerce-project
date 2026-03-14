// ============================================================
// src/app/core/models/product.model.ts
// WHY: Strong typing prevents runtime errors and enables IDE autocomplete.
//      One interface file per domain entity — easy to find and update.
// ============================================================

export interface Product {
  id: number;
  title: string;
  price: number;
  description: string;
  category: string;
  image: string;
  rating: {
    rate: number;
    count: number;
  };
}

// ============================================================
// src/app/core/models/user.model.ts
// ============================================================

export interface User {
  id?: number;
  username: string;
  email: string;
  password?: string;    // never store plaintext — only used during register POST
  name?: {
    firstname: string;
    lastname: string;
  };
  token?: string;       // JWT returned after login
}

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface AuthResponse {
  token: string;
}

// ============================================================
// src/app/core/models/cart.model.ts
// ============================================================

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Cart {
  items: CartItem[];
  totalItems: number;
  totalPrice: number;
}

// ============================================================
// src/app/core/models/order.model.ts
// ============================================================

export interface ShippingDetails {
  firstName: string;
  lastName: string;
  email: string;
  address: string;
  city: string;
  zip: string;
  country: string;
  paymentMethod: 'card' | 'cod';
}

export interface Order {
  id: string;
  items: CartItem[];
  shipping: ShippingDetails;
  totalPrice: number;
  createdAt: Date;
  status: 'pending' | 'confirmed' | 'shipped' | 'delivered';
}
