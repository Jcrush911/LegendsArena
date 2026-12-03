// Profile cosmetics. Cosmetic-only: no match stats or combat values are changed.
export interface CosmeticFrame {
  id: string;
  name: string;
  description: string;
  price: number;
  color: string;
  glow: string;
}

export const COSMETIC_FRAMES: readonly CosmeticFrame[] = [
  { id: 'frame_bronze', name: 'Бронзовая', description: 'Тёплая бронзовая окантовка профиля.', price: 100, color: '#bd8755', glow: 'rgba(189,135,85,.35)' },
  { id: 'frame_azure', name: 'Лазурная', description: 'Холодное синее сияние арены.', price: 250, color: '#55b8ef', glow: 'rgba(85,184,239,.4)' },
  { id: 'frame_emerald', name: 'Изумрудная', description: 'Зелёный свет победителя.', price: 400, color: '#57d6a0', glow: 'rgba(87,214,160,.4)' },
  { id: 'frame_crimson', name: 'Багровая', description: 'Яркая красная рамка для профиля.', price: 600, color: '#e36b83', glow: 'rgba(227,107,131,.45)' },
  { id: 'frame_royal', name: 'Королевская', description: 'Золотое сияние легендарной арены.', price: 900, color: '#f0cf70', glow: 'rgba(240,207,112,.5)' },
];
