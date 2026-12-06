import type { ContentRecord } from "../types";

const captions = [
  "Weekend layers for a slow morning at the market. Linen makes the difference.",
  "The everyday tote that holds flowers, a book, and the rest of my plans.",
  "A cotton tee and coffee: keeping today's outfit simple.",
  "Three ways I style relaxed denim for the city.",
  "Walking everywhere in my favorite clean white sneakers.",
  "Cold morning essentials: a soft beanie and a warm drink.",
  "Sunscreen is the last step of my morning skincare routine.",
  "The lip balm that lives in every bag I own.",
  "My evening routine starts with hydration and a little quiet.",
  "A gentle cleanse after a long day outside.",
  "Sunday reset with a clay mask and a good playlist.",
  "Adding a little brightness to my morning routine.",
  "Pouring the first coffee into a handmade stoneware mug.",
  "Making the reading corner cozy with a woven throw.",
  "A calmer workspace starts with a place for everything.",
  "Fresh stems and an amber vase brighten up the shelf.",
  "Cedar candle, soft light, and time to unwind.",
  "Refreshing the sofa with linen textures this season.",
  "These headphones make my commute feel like studio time.",
  "Small speaker, big soundtrack for cooking dinner.",
  "A compact keyboard for a desk that travels with me.",
  "One travel charger for my weekend electronics kit.",
  "Pocket camera notes from an afternoon photo walk.",
  "Better desk lighting for late-night sketching.",
  "Ten minutes on the yoga mat before the day begins.",
  "Taking water and a little determination on the trail.",
  "My resistance band circuit for a quick home workout.",
  "A running cap that comes along on every sunrise route.",
  "Jump rope intervals when there is no time for the gym.",
  "Recovery matters: rolling out after a long training week.",
  "Packing linen layers and a market tote for a weekend away.",
  "Favorite textures from this week's capsule wardrobe.",
  "A minimal skincare shelf with room for daily essentials.",
  "Simple home details that make a rental feel personal.",
  "My creative desk setup for recording and editing.",
  "A slow stretch and a full water bottle to end the week.",
];

export function createContent(): readonly ContentRecord[] {
  return captions.map((caption, i) => ({
    id: `content-${String(i + 1).padStart(3, "0")}`,
    creatorId: `creator-${String(i % 8 + 1).padStart(3, "0")}`, caption,
    mediaUrl: i % 9 === 8 ? "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4"
      : `https://picsum.photos/seed/ino-content-${i + 1}/800/1000`,
    mediaType: i % 9 === 8 ? "video" : "image",
    publishedAt: new Date(Date.UTC(2026, 10, 30) - Math.floor(i / 2) * 3600000).toISOString(),
    likeCount: 40 + i * 7, isLiked: i % 4 === 0,
    saveCount: 8 + i * 3, isSaved: i % 5 === 0,
    productIds: i % 3 === 0 ? [
      `product-${String(i % 30 + 1).padStart(3, "0")}`,
      `product-${String((i + 7) % 30 + 1).padStart(3, "0")}`,
    ] : [`product-${String(i % 30 + 1).padStart(3, "0")}`],
  }));
}
