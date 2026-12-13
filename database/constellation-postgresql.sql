-- =====================================================
-- Migration: CHÒM SAO (CONSTELLATION) - điểm sao theo nghệ sĩ
-- Backend tự chạy DDL + seed này lúc khởi động (ConstellationRepository.EnsureSchemaAsync).
-- File này chỉ để tham chiếu/kiểm tra thủ công trên PostgreSQL.
-- Quy ước cột: quoted lowercase ("slug", "starindex", "userid", ...) giống toàn bộ schema hiện tại.
-- =====================================================

CREATE TABLE IF NOT EXISTS public.constellation_stars (
    "starid" SERIAL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "starindex" INT NOT NULL,
    "name" TEXT NOT NULL,
    "x" DOUBLE PRECISION NOT NULL,
    "y" DOUBLE PRECISION NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    UNIQUE ("slug", "starindex")
);

CREATE TABLE IF NOT EXISTS public.constellation_rewards (
    "rewardid" SERIAL PRIMARY KEY,
    "slug" TEXT NOT NULL,
    "requiredstars" INT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "badge" TEXT NOT NULL DEFAULT '',
    UNIQUE ("slug", "requiredstars")
);

-- Sao một người dùng đã thắp. "source" idempotent theo đơn: 'order-{orderId}'.
CREATE TABLE IF NOT EXISTS public.user_stars (
    "id" SERIAL PRIMARY KEY,
    "userid" INT NOT NULL,
    "slug" TEXT NOT NULL,
    "starindex" INT NOT NULL,
    "source" TEXT NOT NULL,
    "orderid" INT NULL,
    "createdat" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE ("userid", "source", "slug", "starindex")
);

CREATE INDEX IF NOT EXISTS "idx_user_stars_user_slug"
    ON public.user_stars ("userid", "slug");

CREATE TABLE IF NOT EXISTS public.user_rewards (
    "id" SERIAL PRIMARY KEY,
    "userid" INT NOT NULL,
    "rewardid" INT NOT NULL,
    "unlockedat" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE ("userid", "rewardid")
);

-- Seed sao (đồng bộ với backend/OwniverseApi/ConstellationRepository.cs và js/data/constellations.js)
INSERT INTO public.constellation_stars ("slug", "starindex", "name", "x", "y", "description") VALUES
    ('kairo', 1, 'Bình Minh', 8, 34, 'Ngôi sao đầu tiên của chòm sao KAIRO.'),
    ('kairo', 2, 'Thủy Triều', 24, 22, 'Làn sóng mở đầu cho hành trình thắp sáng.'),
    ('kairo', 3, 'Cá Heo', 40, 30, 'Chú cá heo dẫn lối qua đại dương ánh sao.'),
    ('kairo', 4, 'Ánh Sao', 54, 18, 'Điểm sáng giữa bầu trời đêm KAIRO.'),
    ('kairo', 5, 'Đại Dương', 70, 26, 'Vùng biển sâu nơi các vì sao hội tụ.'),
    ('kairo', 6, 'Aurora', 88, 32, 'Ngôi sao cuối cùng hoàn thiện chòm sao KAIRO.'),
    ('mira', 1, 'Điểm Bắt Đầu', 8, 28, 'Ngôi sao đầu tiên của chòm sao MIRA.'),
    ('mira', 2, 'Vòng Quay', 20, 16, 'Bước khởi đầu cho vòng quay ánh sáng.'),
    ('mira', 3, 'Ánh Peach', 34, 24, 'Sắc cam đào ấm áp của MIRA.'),
    ('mira', 4, 'Quỹ Đạo', 46, 14, 'Đường quỹ đạo nâng các vì sao lên cao.'),
    ('mira', 5, 'Điểm Cực', 58, 24, 'Điểm cực đạt độ sáng giữa chòm sao.'),
    ('mira', 6, 'Hào Quang', 70, 16, 'Hào quang bao quanh chòm sao MIRA.'),
    ('mira', 7, 'Thăng Hoa', 82, 26, 'Khoảnh khắc thăng hoa trước khi chốt sao.'),
    ('mira', 8, 'Orbit', 92, 20, 'Ngôi sao cuối cùng hoàn thiện chòm sao MIRA.'),
    ('rhea', 1, 'Tia Lửa Đầu', 10, 36, 'Ngôi sao đầu tiên của chòm sao RHEA.'),
    ('rhea', 2, 'Hoa Hồng', 22, 22, 'Đóa hồng đầu tiên nở giữa bầu trời.'),
    ('rhea', 3, 'Đóa Đỏ', 36, 30, 'Sắc đỏ rực rỡ của chòm sao RHEA.'),
    ('rhea', 4, 'Nhịp Tim', 48, 16, 'Nhịp đập mạnh mẽ thắp sáng bầu trời.'),
    ('rhea', 5, 'Ánh Crimson', 60, 28, 'Ánh sáng crimson đầy nội lực.'),
    ('rhea', 6, 'Đam Mê', 72, 18, 'Ngọn lửa đam mê không ngừng cháy.'),
    ('rhea', 7, 'Rực Rỡ', 82, 30, 'Điểm sáng rực rỡ trước ngôi sao cuối cùng.'),
    ('rhea', 8, 'Toàn Thắng', 90, 24, 'Khoảnh khắc toàn thắng đang đến gần.'),
    ('rhea', 9, 'ECLIPSE', 50, 44, 'Ngôi sao cuối cùng hoàn thiện chòm sao RHEA.')
ON CONFLICT ("slug", "starindex") DO NOTHING;

INSERT INTO public.constellation_rewards ("slug", "requiredstars", "name", "description", "badge") VALUES
    ('kairo', 2, 'Photocard Aurora Blue', 'Photocard phiên bản Aurora Blue độc quyền.', '🖼️'),
    ('kairo', 4, 'Huy hiệu Cá Heo', 'Huy hiệu cá heo dành cho người hâm mộ KAIRO.', '🐬'),
    ('kairo', 6, 'First Light (Demo)', 'Phần quà demo ''First Light''.', '🎵'),
    ('mira', 3, 'Photocard Peach Aurora', 'Photocard phiên bản Peach Aurora độc quyền.', '🖼️'),
    ('mira', 6, 'Huy hiệu Bươm Bướm', 'Huy hiệu bươm bướm dành cho người hâm mộ MIRA.', '🦋'),
    ('mira', 8, 'Orbit (Demo)', 'Phần quà demo ''Orbit''.', '🎵'),
    ('rhea', 3, 'Photocard Crimson Red', 'Photocard phiên bản Crimson Red độc quyền.', '🖼️'),
    ('rhea', 6, 'Huy hiệu Hoa Hồng', 'Huy hiệu hoa hồng dành cho người hâm mộ RHEA.', '🌹'),
    ('rhea', 9, 'ECLIPSE (Demo)', 'Phần quà demo ''ECLIPSE''.', '🎵')
ON CONFLICT ("slug", "requiredstars") DO NOTHING;
