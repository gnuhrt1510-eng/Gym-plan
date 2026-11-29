/** Món ăn thường gặp với khẩu phần phổ biến — số liệu ước lượng để tính nhanh, không cần cân đo. */
export interface Dish {
  id: string
  name: string
  portion: string
  kcal: number
  protein: number
  carbs: number
  fat: number
  /** từ khoá phụ để tìm (không dấu cũng được) */
  tags?: string
}

const d = (id: string, name: string, portion: string, kcal: number, protein: number, carbs: number, fat: number, tags = ''): Dish => ({
  id,
  name,
  portion,
  kcal,
  protein,
  carbs,
  fat,
  tags,
})

export const DISHES: Dish[] = [
  // Món nước
  d('pho-bo', 'Beef pho', '1 bowl', 450, 25, 55, 12, 'pho pho bo'),
  d('pho-ga', 'Chicken pho', '1 bowl', 400, 25, 55, 8, 'pho pho ga'),
  d('bun-bo', 'Bun bo Hue', '1 bowl', 550, 28, 65, 18, 'bun bun bo hue'),
  d('bun-cha', 'Bun cha', '1 serving', 600, 28, 70, 22, 'bun bun cha'),
  d('bun-rieu', 'Bun rieu (crab noodle soup)', '1 bowl', 450, 20, 60, 14, 'bun bun rieu'),
  d('bun-thit-nuong', 'Grilled pork vermicelli', '1 bowl', 550, 25, 70, 18, 'bun bun thit nuong'),
  d('bun-dau', 'Bun dau mam tom', '1 serving', 700, 30, 70, 32, 'bun bun dau mam tom'),
  d('hu-tieu', 'Hu tieu noodle soup', '1 bowl', 450, 20, 60, 13, 'hu tieu'),
  d('mi-quang', 'Mi Quang noodles', '1 bowl', 550, 25, 65, 20, 'mi quang'),
  d('banh-canh', 'Banh canh noodle soup', '1 bowl', 450, 18, 65, 12, 'banh canh'),
  d('chao', 'Rice porridge', '1 bowl', 300, 15, 45, 6, 'chao thit chao ga'),
  d('mi-tom', 'Instant noodles', '1 pack', 350, 7, 50, 14, 'mi tom mi goi'),
  d('mi-tom-trung', 'Instant noodles + egg', '1 bowl', 430, 13, 50, 19, 'mi tom mi goi trung'),

  // Cơm
  d('com-trang', 'White rice', '1 bowl', 200, 4, 44, 0.5, 'com com trang'),
  d('com-ga', 'Chicken rice', '1 plate', 600, 35, 75, 15, 'com com ga'),
  d('com-tam', 'Broken rice with pork chop', '1 plate', 650, 30, 80, 22, 'com suon com tam suon'),
  d('com-tam-full', 'Broken rice combo (chop, skin, egg cake, egg)', '1 plate', 850, 40, 85, 38, 'com suon com tam suon bi cha trung'),
  d('com-van-phong', 'Rice set (rice + main + veg)', '1 serving', 600, 28, 80, 18, 'com binh dan com van phong com mon man rau'),
  d('com-chien', 'Fried rice', '1 plate', 650, 18, 85, 25, 'com rang com chien'),
  d('com-bo', 'Rice with beef stir-fry', '1 plate', 650, 32, 75, 22, 'com com bo xao'),
  d('com-ca', 'Rice with braised fish', '1 serving', 550, 28, 75, 14, 'com com ca kho'),

  // Đạm lẻ
  d('uc-ga', 'Chicken breast', '100g', 165, 31, 0, 3.6, 'ga uc ga'),
  d('dui-ga', 'Chicken thigh', '1 piece', 250, 25, 0, 16, 'ga dui ga'),
  d('thit-bo', 'Beef', '100g', 190, 27, 0, 8, 'bo thit bo'),
  d('thit-heo', 'Lean pork', '100g', 145, 21, 0, 6, 'lon thit heo nac'),
  d('ba-roi', 'Pork belly', '100g', 400, 15, 0, 38, 'heo thit ba roi'),
  d('ca', 'Fish (basa, mackerel…)', '100g', 130, 20, 0, 5, 'ca basa ca thu'),
  d('ca-hoi', 'Salmon', '100g', 210, 20, 0, 13, 'ca hoi'),
  d('tom', 'Shrimp', '100g', 100, 24, 0, 0.5, 'tom'),
  d('trung', 'Egg', '1', 72, 6.3, 0.4, 4.8, 'trung luoc op la trung ga'),
  d('trung-vit-lon', 'Balut', '1', 180, 14, 1, 13, 'trung hot vit lon'),
  d('dau-hu', 'Tofu', '1 block', 110, 12, 3, 6, 'dau phu dau hu'),
  d('whey', 'Whey protein', '1 scoop', 120, 24, 3, 1.5, 'sua protein whey protein'),

  // Bánh, đồ ăn sáng
  d('banh-mi-thit', 'Pork banh mi', '1 loaf', 450, 18, 55, 17, 'banh mi banh mi thit'),
  d('banh-mi-trung', 'Egg banh mi', '1 loaf', 380, 15, 50, 13, 'banh mi banh mi trung'),
  d('banh-mi-khong', 'Plain baguette', '1 loaf', 240, 8, 46, 3, 'banh mi banh mi khong'),
  d('xoi', 'Sticky rice', '1 pack', 450, 10, 80, 10, 'xoi'),
  d('banh-cuon', 'Steamed rice rolls', '1 plate', 400, 15, 60, 10, 'banh cuon'),
  d('banh-bao', 'Steamed bun', '1 piece', 300, 10, 45, 9, 'banh bao'),
  d('banh-xeo', 'Banh xeo pancake', '1 piece', 300, 10, 25, 18, 'banh xeo'),
  d('goi-cuon', 'Fresh spring roll', '1 roll', 70, 4, 10, 1.5, 'goi cuon'),
  d('yen-mach', 'Oats', '50g', 195, 8, 33, 3.5, 'oat yen mach'),
  d('khoai-lang', 'Sweet potato', '1 (200g)', 170, 3, 40, 0.2, 'khoai lang'),

  // Sữa, trái cây, ăn vặt
  d('sua-tuoi', 'Milk', '1 carton (180ml)', 115, 6, 9, 6, 'sua sua tuoi'),
  d('sua-chua', 'Yogurt', '1 cup', 100, 4, 15, 3, 'yaourt sua chua'),
  d('chuoi', 'Banana', '1', 105, 1.3, 27, 0.4, 'trai cay chuoi'),
  d('tao', 'Apple', '1', 95, 0.5, 25, 0.3, 'trai cay tao'),
  d('dau-phong', 'Peanuts / nuts', '1 handful (30g)', 170, 7, 5, 14, 'hat dieu dau phong hat'),
  d('rau', 'Vegetables', '1 plate', 50, 3, 8, 0.5, 'rau luoc salad'),
  d('canh', 'Vegetable soup', '1 bowl', 60, 4, 6, 2, 'canh rau'),

  // Đồ ăn nhanh, đồ uống
  d('ga-ran', 'Fried chicken', '1 piece', 320, 20, 10, 22, 'kfc ga ran'),
  d('pizza', 'Pizza', '1 piece', 285, 12, 36, 10, 'pizza'),
  d('hamburger', 'Hamburger', '1 piece', 500, 25, 45, 25, 'burger hamburger'),
  d('lau', 'Hot pot', '1 serving', 700, 40, 50, 35, 'lau'),
  d('tra-sua', 'Bubble milk tea', '1 medium', 350, 3, 60, 10, 'tra sua tran chau'),
  d('cafe-sua', 'Iced milk coffee', '1 glass', 150, 2, 25, 4, 'ca phe bac xiu ca phe sua'),
  d('nuoc-ngot', 'Soft drink', '1 can', 140, 0, 35, 0, 'coca pepsi nuoc ngot'),
  d('bia', 'Beer', '1 can', 150, 1, 13, 0, 'bia'),
]

export const DISH_MAP: Record<string, Dish> = Object.fromEntries(DISHES.map((x) => [x.id, x]))
