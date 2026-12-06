import { categories, type Product, type StockStatus } from "../types";

const catalog = [
  ["Linen Weekend Shirt", "Fieldwork", 6800], ["Canvas Market Tote", "Everyday", 3200],
  ["Ribbed Cotton Tee", "Thread", 2400], ["Relaxed Denim Jeans", "Indigo", 8900],
  ["Leather City Sneakers", "Stride", 12000], ["Wool Rib Beanie", "North", 2800],
  ["Daily Mineral Sunscreen", "Sunroom", 2600], ["Hydrating Lip Balm", "Dew", 900],
  ["Ceramide Night Cream", "Barrier", 3800], ["Botanical Face Cleanser", "Root", 2200],
  ["Rose Clay Mask", "Petal", 3000], ["Vitamin C Serum", "Bright", 4200],
  ["Stoneware Coffee Mug", "Kiln", 1800], ["Woven Cotton Throw", "Hearth", 5400],
  ["Oak Desk Organizer", "Grain", 4500], ["Amber Glass Vase", "Forma", 3500],
  ["Soy Cedar Candle", "Still", 2900], ["Linen Cushion Cover", "Nest", 2400],
  ["Wireless Studio Headphones", "Wave", 14900], ["Portable Bluetooth Speaker", "Echo", 7900],
  ["Compact Mechanical Keyboard", "Keycraft", 9900], ["USB-C Travel Charger", "Volt", 3900],
  ["Pocket Digital Camera", "Frame", 24900], ["Adjustable Desk Lamp", "Luma", 5900],
  ["Cork Yoga Mat", "Ground", 6500], ["Insulated Water Bottle", "Flow", 3400],
  ["Resistance Band Set", "Motion", 2500], ["Trail Running Cap", "Summit", 2900],
  ["Adjustable Jump Rope", "Tempo", 1900], ["Recovery Foam Roller", "Reset", 3800],
] as const;
const photos = ["1483985988355-763728e1935b", "1596462502278-27bfdc403348",
  "1494438639946-1ebd1d20bf85", "1505740420928-5e560c06d30e", "1518611012118-696072aa579a"];
const stock: readonly StockStatus[] = ["in_stock", "low_stock", "out_of_stock"];

export function createProducts(): readonly Product[] {
  return catalog.map(([title, brand, price], i) => ({
    id: `product-${String(i + 1).padStart(3, "0")}`, title, brand, price,
    image: `https://images.unsplash.com/photo-${photos[Math.floor(i / 6)]}?w=480&fit=crop`,
    currency: "USD", category: categories[Math.floor(i / 6)], stockStatus: stock[i % 3],
  }));
}
