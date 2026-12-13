/* =========================================================
   OWNIVERSE – Dữ liệu chòm sao (CONSTELLATION)
   Đồng bộ với seed phía backend:
   backend/OwniverseApi/ConstellationRepository.cs
   Phải nạp trước js/common/constellation.js.
   ========================================================= */

window.OWNIVERSE_CONSTELLATIONS = {
    kairo: {
        slug: "kairo",
        name: "KAIRO",
        color: "#38bdf8",
        stars: [
            { index: 1, name: "Bình Minh", x: 8, y: 34, description: "Ngôi sao đầu tiên của chòm sao KAIRO." },
            { index: 2, name: "Thủy Triều", x: 24, y: 22, description: "Làn sóng mở đầu cho hành trình thắp sáng." },
            { index: 3, name: "Cá Heo", x: 40, y: 30, description: "Chú cá heo dẫn lối qua đại dương ánh sao." },
            { index: 4, name: "Ánh Sao", x: 54, y: 18, description: "Điểm sáng giữa bầu trời đêm KAIRO." },
            { index: 5, name: "Đại Dương", x: 70, y: 26, description: "Vùng biển sâu nơi các vì sao hội tụ." },
            { index: 6, name: "Aurora", x: 88, y: 32, description: "Ngôi sao cuối cùng hoàn thiện chòm sao KAIRO." }
        ],
        rewards: [
            { requiredStars: 2, name: "Photocard Aurora Blue", description: "Photocard phiên bản Aurora Blue độc quyền.", badge: "🖼️" },
            { requiredStars: 4, name: "Huy hiệu Cá Heo", description: "Huy hiệu cá heo dành cho người hâm mộ KAIRO.", badge: "🐬" },
            { requiredStars: 6, name: "First Light (Demo)", description: "Phần quà demo 'First Light'.", badge: "🎵" }
        ]
    },
    mira: {
        slug: "mira",
        name: "MIRA",
        color: "#fdba74",
        stars: [
            { index: 1, name: "Điểm Bắt Đầu", x: 8, y: 28, description: "Ngôi sao đầu tiên của chòm sao MIRA." },
            { index: 2, name: "Vòng Quay", x: 20, y: 16, description: "Bước khởi đầu cho vòng quay ánh sáng." },
            { index: 3, name: "Ánh Peach", x: 34, y: 24, description: "Sắc cam đào ấm áp của MIRA." },
            { index: 4, name: "Quỹ Đạo", x: 46, y: 14, description: "Đường quỹ đạo nâng các vì sao lên cao." },
            { index: 5, name: "Điểm Cực", x: 58, y: 24, description: "Điểm cực đạt độ sáng giữa chòm sao." },
            { index: 6, name: "Hào Quang", x: 70, y: 16, description: "Hào quang bao quanh chòm sao MIRA." },
            { index: 7, name: "Thăng Hoa", x: 82, y: 26, description: "Khoảnh khắc thăng hoa trước khi chốt sao." },
            { index: 8, name: "Orbit", x: 92, y: 20, description: "Ngôi sao cuối cùng hoàn thiện chòm sao MIRA." }
        ],
        rewards: [
            { requiredStars: 3, name: "Photocard Peach Aurora", description: "Photocard phiên bản Peach Aurora độc quyền.", badge: "🖼️" },
            { requiredStars: 6, name: "Huy hiệu Bươm Bướm", description: "Huy hiệu bươm bướm dành cho người hâm mộ MIRA.", badge: "🦋" },
            { requiredStars: 8, name: "Orbit (Demo)", description: "Phần quà demo 'Orbit'.", badge: "🎵" }
        ]
    },
    rhea: {
        slug: "rhea",
        name: "RHEA",
        color: "#ef4444",
        stars: [
            { index: 1, name: "Tia Lửa Đầu", x: 10, y: 36, description: "Ngôi sao đầu tiên của chòm sao RHEA." },
            { index: 2, name: "Hoa Hồng", x: 22, y: 22, description: "Đóa hồng đầu tiên nở giữa bầu trời." },
            { index: 3, name: "Đóa Đỏ", x: 36, y: 30, description: "Sắc đỏ rực rỡ của chòm sao RHEA." },
            { index: 4, name: "Nhịp Tim", x: 48, y: 16, description: "Nhịp đập mạnh mẽ thắp sáng bầu trời." },
            { index: 5, name: "Ánh Crimson", x: 60, y: 28, description: "Ánh sáng crimson đầy nội lực." },
            { index: 6, name: "Đam Mê", x: 72, y: 18, description: "Ngọn lửa đam mê không ngừng cháy." },
            { index: 7, name: "Rực Rỡ", x: 82, y: 30, description: "Điểm sáng rực rỡ trước ngôi sao cuối cùng." },
            { index: 8, name: "Toàn Thắng", x: 90, y: 24, description: "Khoảnh khắc toàn thắng đang đến gần." },
            { index: 9, name: "ECLIPSE", x: 50, y: 44, description: "Ngôi sao cuối cùng hoàn thiện chòm sao RHEA." }
        ],
        rewards: [
            { requiredStars: 3, name: "Photocard Crimson Red", description: "Photocard phiên bản Crimson Red độc quyền.", badge: "🖼️" },
            { requiredStars: 6, name: "Huy hiệu Hoa Hồng", description: "Huy hiệu hoa hồng dành cho người hâm mộ RHEA.", badge: "🌹" },
            { requiredStars: 9, name: "ECLIPSE (Demo)", description: "Phần quà demo 'ECLIPSE'.", badge: "🎵" }
        ]
    }
};
