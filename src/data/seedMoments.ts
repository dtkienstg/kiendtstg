import type { MomentItem } from '../types/moment';

export interface PresetArtwork {
  id: string;
  label: string;
  imageUrl: string;
  aspectRatio: '16:9' | '4:3' | '3:4' | '1:1';
}

export const PRESET_ARTWORKS: readonly PresetArtwork[] = [
  {
    id: 'preset_coffee',
    label: 'Cà phê ban công sớm',
    imageUrl: '/src/assets/images/hero_morning_coffee_1797343109672.jpg',
    aspectRatio: '16:9',
  },
  {
    id: 'preset_rain',
    label: 'Con hẻm sau mưa',
    imageUrl: '/src/assets/images/moment_street_rain_1797343108414.jpg',
    aspectRatio: '3:4',
  },
  {
    id: 'preset_dinner',
    label: 'Bữa cơm tối ấm áp',
    imageUrl: '/src/assets/images/moment_family_dinner_1797343108886.jpg',
    aspectRatio: '4:3',
  },
  {
    id: 'preset_dalat',
    label: 'Sương sớm đồi thông',
    imageUrl: '/src/assets/images/moment_dalat_mist_1797343111154.jpg',
    aspectRatio: '4:3',
  },
  {
    id: 'preset_bookstore',
    label: 'Góc tiệm sách chiều',
    imageUrl: '/src/assets/images/moment_bookstore_afternoon_1797343110119.jpg',
    aspectRatio: '3:4',
  },
  {
    id: 'preset_river',
    label: 'Hoàng hôn bên sông',
    imageUrl: '/src/assets/images/moment_sunset_river_1797343109935.jpg',
    aspectRatio: '16:9',
  },
] as const;

export const SEED_MOMENTS: readonly MomentItem[] = [
  {
    id: 'seed_01',
    uid: 'local',
    title: 'Ly cà phê sữa đá đầu ngày ngoài ban công',
    story:
      'Bảy giờ sáng, nắng sớm nghiêng qua giàn dương xỉ rọi xuống mặt bàn gỗ cũ. Tiếng xe cộ dưới phố bắt đầu rộn ràng, còn trên này chỉ có tiếng đá lách cách trong ly cà phê vừa pha và khoảng tĩnh lặng đủ để bắt đầu một ngày chậm rãi.',
    date: '2026-12-14',
    category: 'Buổi sáng',
    location: 'Ban công nhà, Quận 3',
    mood: 'Bình yên',
    imageUrl: '/src/assets/images/hero_morning_coffee_1797343109672.jpg',
    localMediaKey: '',
    aspectRatio: '16:9',
    isFavorite: true,
    createdAtMs: 1797240000000,
    updatedAtMs: 1797240000000,
  },
  {
    id: 'seed_02',
    uid: 'local',
    title: 'Con hẻm nhỏ vừa tạnh cơn mưa chiều',
    story:
      'Cơn mưa rào ghé ngang rồi dứt nhanh, để lại mặt đá hẻm ướt sũng phản chiếu ánh đèn lồng vàng từ quán cà phê đầu ngõ. Chiếc xe đạp cũ dựng bên mảng tường rêu phong bỗng trở thành một khung hình rất đỗi dịu dàng.',
    date: '2026-12-10',
    category: 'Phố phường',
    location: 'Ngõ nhỏ phố cổ',
    mood: 'Hoài niệm',
    imageUrl: '/src/assets/images/moment_street_rain_1797343108414.jpg',
    localMediaKey: '',
    aspectRatio: '3:4',
    isFavorite: true,
    createdAtMs: 1796900000000,
    updatedAtMs: 1796900000000,
  },
  {
    id: 'seed_03',
    uid: 'local',
    title: 'Bữa cơm tối đông đủ tiếng cười',
    story:
      'Không cần dịp lễ lạt cầu kỳ, chỉ cần nồi thịt kho trứng nóng hổi đặt giữa bàn gỗ cùng đĩa rau luộc xanh mướt. Mọi câu chuyện vụn vặt suốt cả tuần bỗng nhẹ tênh khi cả nhà ngồi quây quần bên ánh đèn vàng.',
    date: '2026-12-06',
    category: 'Bữa cơm',
    location: 'Bếp nhà cuối tuần',
    mood: 'Ấm áp',
    imageUrl: '/src/assets/images/moment_family_dinner_1797343108886.jpg',
    localMediaKey: '',
    aspectRatio: '4:3',
    isFavorite: true,
    createdAtMs: 1796550000000,
    updatedAtMs: 1796550000000,
  },
  {
    id: 'seed_04',
    uid: 'local',
    title: 'Sương sớm bảng lảng qua thung lũng thông',
    story:
      'Sáu giờ sáng ở hiên gỗ, hai tách trà nóng bốc khói giữa cái se lạnh vùng cao. Những tia nắng đầu tiên xuyên qua tán thông dày tạo thành từng dải sáng mềm như lụa giữa biển sương mù.',
    date: '2026-11-28',
    category: 'Du ngoạn',
    location: 'Đồi thông Đà Lạt',
    mood: 'Tĩnh lặng',
    imageUrl: '/src/assets/images/moment_dalat_mist_1797343111154.jpg',
    localMediaKey: '',
    aspectRatio: '4:3',
    isFavorite: false,
    createdAtMs: 1795850000000,
    updatedAtMs: 1795850000000,
  },
  {
    id: 'seed_05',
    uid: 'local',
    title: 'Buổi chiều nán lại bên tiệm sách cũ',
    story:
      'Nắng chiều xiên qua khung cửa gỗ cao, rọi lên những chồng sách giấy ngả màu và trang sổ tay còn dang dở. Mùi giấy cũ hòa với tách trà ấm khiến thời gian như chậm lại vài nhịp.',
    date: '2026-11-19',
    category: 'Buổi sáng',
    location: 'Tiệm sách góc phố',
    mood: 'Tĩnh lặng',
    imageUrl: '/src/assets/images/moment_bookstore_afternoon_1797343110119.jpg',
    localMediaKey: '',
    aspectRatio: '3:4',
    isFavorite: false,
    createdAtMs: 1795080000000,
    updatedAtMs: 1795080000000,
  },
  {
    id: 'seed_06',
    uid: 'local',
    title: 'Chiều hoàng hôn tản bộ ven sông',
    story:
      'Bầu trời chuyển dần sang sắc cam hồng phản chiếu lấp lánh trên mặt nước phẳng lặng. Đôi bạn trẻ nắm tay nhau dạo bước chậm rãi dưới hàng đèn đường vừa lên ánh vàng đầu tiên.',
    date: '2026-11-12',
    category: 'Gia đình & Bạn bè',
    location: 'Bờ kè ven sông',
    mood: 'Rộn ràng',
    imageUrl: '/src/assets/images/moment_sunset_river_1797343109935.jpg',
    localMediaKey: '',
    aspectRatio: '16:9',
    isFavorite: false,
    createdAtMs: 1794470000000,
    updatedAtMs: 1794470000000,
  },
];
