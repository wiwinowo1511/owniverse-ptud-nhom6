# =====================================================
# OWNIVERSE - KIEM TRA TU DONG API (Tai khoan + Nghe si + Quan tri)
#
# Cach chay (mo terminal MOI, backend van dang chay o terminal cu):
#   powershell -ExecutionPolicy Bypass -File .\test-api.ps1
#
# Dong [PASS] mau xanh = dat, dong [FAIL] mau do = loi.
# =====================================================

$base = if ($env:OWNIVERSE_API_BASE) {
    $env:OWNIVERSE_API_BASE.TrimEnd("/")
}
else {
    "http://localhost:3000"
}
$script:pass = 0
$script:fail = 0

function Invoke-Api {
    param([string]$Method, [string]$Path, $Body = $null, [string]$Token = "")

    $params = @{
        Uri             = "$base$Path"
        Method          = $Method
        UseBasicParsing = $true
        Headers         = @{}
    }
    if ($Token) { $params.Headers["Authorization"] = "Bearer $Token" }
    if ($null -ne $Body) {
        $json = $Body | ConvertTo-Json -Depth 10
        $params.Body = [System.Text.Encoding]::UTF8.GetBytes($json)
        $params.ContentType = "application/json; charset=utf-8"
    }

    $status = 0
    $content = ""
    try {
        $r = Invoke-WebRequest @params
        $status = [int]$r.StatusCode
        $content = $r.Content
    }
    catch {
        $resp = $_.Exception.Response
        if ($null -eq $resp) {
            Write-Host "KHONG KET NOI DUOC toi $base . Hay chay backend (dotnet run) truoc." -ForegroundColor Red
            exit 1
        }
        $status = [int]$resp.StatusCode
        if ($_.ErrorDetails -and $_.ErrorDetails.Message) {
            $content = $_.ErrorDetails.Message
        }
        else {
            try {
                $reader = New-Object System.IO.StreamReader($resp.GetResponseStream())
                $content = $reader.ReadToEnd()
            }
            catch { }
        }
    }

    $data = $null
    if ($content) {
        try { $data = $content | ConvertFrom-Json } catch { }
    }
    return [pscustomobject]@{ Status = $status; Data = $data }
}

function Check {
    param([string]$Name, [bool]$Ok)
    if ($Ok) {
        Write-Host "  [PASS] $Name" -ForegroundColor Green
        $script:pass++
    }
    else {
        Write-Host "  [FAIL] $Name" -ForegroundColor Red
        $script:fail++
    }
}

$rand = Get-Random -Minimum 1000 -Maximum 99999
$email = "test$rand@gmail.com"
$artistsAtStart = Invoke-Api GET "/api/artists"
$kairoArtistId = (@($artistsAtStart.Data) | Where-Object { $_.slug -eq "kairo" } | Select-Object -First 1).id
$rheaArtistId = (@($artistsAtStart.Data) | Where-Object { $_.slug -eq "rhea" } | Select-Object -First 1).id

# =====================================================
Write-Host ""
Write-Host "=== TAI KHOAN ===" -ForegroundColor Cyan
# =====================================================

$r = Invoke-Api POST "/api/auth/login" @{ email = "customer@owniverse.com"; password = "sai-mat-khau" }
Check "Dang nhap sai mat khau -> 401" ($r.Status -eq 401)

$r = Invoke-Api POST "/api/auth/login" @{ email = "customer@owniverse.com"; password = "Customer123" }
Check "Dang nhap tai khoan demo -> 200 va co token" ($r.Status -eq 200 -and [bool]$r.Data.token)
$demoToken = $r.Data.token

$r = Invoke-Api GET "/api/users/me"
Check "Xem ho so khi chua dang nhap -> 401" ($r.Status -eq 401)

$r = Invoke-Api GET "/api/users/me" -Token $demoToken
Check "Xem ho so khi da dang nhap -> 200, dung email" ($r.Status -eq 200 -and $r.Data.email -eq "customer@owniverse.com")
Check "Ho so khong tra ve mat khau" ($null -eq $r.Data.password)

$r = Invoke-Api POST "/api/auth/register" @{ fullName = "Nguyen Test"; username = "test$rand"; email = $email; phone = "0912345678"; password = "matkhau123" }
Check "Dang ky tai khoan moi -> 201" ($r.Status -eq 201)

$r = Invoke-Api POST "/api/auth/register" @{ fullName = "Nguyen Test"; username = "test$rand"; email = $email; phone = "0912345678"; password = "matkhau123" }
Check "Dang ky trung email -> 409" ($r.Status -eq 409)

$r = Invoke-Api POST "/api/auth/register" @{ fullName = ""; email = "a@b.com"; password = "" }
Check "Dang ky thieu thong tin -> 400" ($r.Status -eq 400)

$r = Invoke-Api POST "/api/auth/login" @{ email = $email; password = "matkhau123" }
Check "Dang nhap bang tai khoan vua dang ky -> 200" ($r.Status -eq 200 -and [bool]$r.Data.token)
Check "Tai khoan moi co vai tro customer" ($r.Data.user.role -eq "customer")
Check "So dien thoai luc dang ky duoc luu" ($r.Data.user.phone -eq "0912345678")
$token = $r.Data.token

$r = Invoke-Api PUT "/api/users/me" @{ fullName = "Nguyen Van Moi"; email = $email; phone = "0987654321" } -Token $token
Check "Cap nhat ho so -> 200, du lieu moi" ($r.Status -eq 200 -and $r.Data.user.fullName -eq "Nguyen Van Moi" -and $r.Data.user.phone -eq "0987654321")

$r = Invoke-Api GET "/api/users/me" -Token $token
Check "Ho so da duoc luu lai" ($r.Data.fullName -eq "Nguyen Van Moi")

$r = Invoke-Api PUT "/api/users/me" @{ fullName = "X"; email = "customer@owniverse.com"; phone = "0900000000" } -Token $token
Check "Doi sang email da co nguoi dung -> 409" ($r.Status -eq 409)

$r = Invoke-Api PUT "/api/users/me" @{ fullName = "X" }
Check "Cap nhat ho so khi chua dang nhap -> 401" ($r.Status -eq 401)

$r = Invoke-Api PUT "/api/users/me/password" @{ oldPassword = "sai"; newPassword = "matkhaumoi123" } -Token $token
Check "Doi mat khau, sai mat khau cu -> 400" ($r.Status -eq 400)

$r = Invoke-Api PUT "/api/users/me/password" @{ oldPassword = "matkhau123"; newPassword = "123" } -Token $token
Check "Doi mat khau, mat khau moi qua ngan -> 400" ($r.Status -eq 400)

$r = Invoke-Api PUT "/api/users/me/password" @{ oldPassword = "matkhau123"; newPassword = "matkhaumoi123" } -Token $token
Check "Doi mat khau dung -> 200" ($r.Status -eq 200)

$r = Invoke-Api POST "/api/auth/login" @{ email = $email; password = "matkhau123" }
Check "Dang nhap bang mat khau cu -> 401" ($r.Status -eq 401)

$r = Invoke-Api POST "/api/auth/login" @{ email = $email; password = "matkhaumoi123" }
Check "Dang nhap bang mat khau moi -> 200" ($r.Status -eq 200 -and [bool]$r.Data.token)
$token = $r.Data.token

$r = Invoke-Api POST "/api/auth/logout" -Token $token
Check "Dang xuat -> 200" ($r.Status -eq 200)

$r = Invoke-Api GET "/api/users/me" -Token $token
Check "Token sau khi dang xuat khong dung duoc nua -> 401" ($r.Status -eq 401)

# =====================================================
Write-Host ""
Write-Host "=== NGHE SI (xem va theo doi) ===" -ForegroundColor Cyan
# =====================================================

$r = Invoke-Api GET "/api/artists"
Check "Danh sach nghe si -> 200, co it nhat 3 nghe si" ($r.Status -eq 200 -and @($r.Data).Count -ge 3)
$bad = @($r.Data | Where-Object { -not $_.slug -or -not $_.name -or -not $_.photo -or -not $_.summary })
Check "Moi nghe si deu co slug, name, photo, summary" ($bad.Count -eq 0)

$r = Invoke-Api GET "/api/artists/kairo"
Check "Chi tiet theo slug (kairo) -> 200" ($r.Status -eq 200 -and $r.Data.name -eq "KAIRO")
Check "KAIRO co 5 dau an, 3 hoat dong, 2 MV" (@($r.Data.information).Count -eq 5 -and @($r.Data.activities).Count -eq 3 -and @($r.Data.musicVideos).Count -eq 2)
Check "KAIRO co mang xa hoi va banner quang ba" ([bool]$r.Data.social.youtube -and [bool]$r.Data.promotion.title)

$r = Invoke-Api GET "/api/artists/$kairoArtistId"
Check "Chi tiet theo id (1) -> 200, ra KAIRO" ($r.Status -eq 200 -and $r.Data.slug -eq "kairo")

$r = Invoke-Api GET "/api/artists/MIRA"
Check "Slug viet hoa (MIRA) van tim duoc -> 200" ($r.Status -eq 200 -and $r.Data.name -eq "MIRA")

$r = Invoke-Api GET "/api/artists/khong-co"
Check "Nghe si khong ton tai -> 404" ($r.Status -eq 404)

$r = Invoke-Api POST "/api/artists/$kairoArtistId/follow"
Check "Theo doi khi chua dang nhap -> 401" ($r.Status -eq 401)

$login = Invoke-Api POST "/api/auth/login" @{ email = $email; password = "matkhaumoi123" }
$token = $login.Data.token

$r = Invoke-Api POST "/api/artists/$kairoArtistId/follow" -Token $token
Check "Theo doi nghe si 1 -> 200" ($r.Status -eq 200)

$r = Invoke-Api POST "/api/artists/$kairoArtistId/follow" -Token $token
Check "Theo doi lan 2 van 200 (khong bi trung)" ($r.Status -eq 200)

$r = Invoke-Api GET "/api/users/me/following" -Token $token
Check "Danh sach dang theo doi co dung KAIRO" (@($r.Data).Count -eq 1 -and @($r.Data)[0] -eq $kairoArtistId)

$r = Invoke-Api POST "/api/artists/999/follow" -Token $token
Check "Theo doi nghe si khong ton tai -> 404" ($r.Status -eq 404)

$r = Invoke-Api DELETE "/api/artists/$kairoArtistId/follow" -Token $token
Check "Bo theo doi -> 200" ($r.Status -eq 200)

$r = Invoke-Api GET "/api/users/me/following" -Token $token
Check "Sau khi bo theo doi, danh sach rong" (@($r.Data).Count -eq 0)

# =====================================================
Write-Host ""
Write-Host "=== NGHE SI (admin quan ly) ===" -ForegroundColor Cyan
# =====================================================

$newArtist = @{
    name        = "Test Artist $rand"
    genre       = "Pop"
    description = "Nghe si thu nghiem"
    photo       = "images/avatar/default.jpg"
    summary     = "Ho so nghe si duoc tao boi kiem thu API."
    information = @(@{ year = "2026"; title = "Debut"; description = "Test" })
}

$r = Invoke-Api POST "/api/artists" $newArtist
Check "Them nghe si khi chua dang nhap -> 401" ($r.Status -eq 401)

$r = Invoke-Api POST "/api/artists" $newArtist -Token $token
Check "Khach hang them nghe si -> 403" ($r.Status -eq 403)

$admin = Invoke-Api POST "/api/auth/login" @{ email = "admin@owniverse.com"; password = "admin123" }
Check "Dang nhap admin -> 200, vai tro admin" ($admin.Status -eq 200 -and $admin.Data.user.role -eq "admin")
$adminToken = $admin.Data.token
$usersAtStart = Invoke-Api GET "/api/admin/users" -Token $adminToken
$customerUserId = (@($usersAtStart.Data) | Where-Object { $_.email -eq "customer@owniverse.com" } | Select-Object -First 1).id
$kairoUserId = (@($usersAtStart.Data) | Where-Object { $_.email -eq "kairo@owniverse.com" } | Select-Object -First 1).id

$initialArtistEmail = "initial-artist$rand@owniverse.com"
$r = Invoke-Api POST "/api/admin/users" @{
    fullName = "Nghe si thu nghiem"
    email = $initialArtistEmail
    password = "Artist12345"
    role = "artist"
} -Token $adminToken
Check "Tao tai khoan Artist cho ho so thu nghiem -> 201" ($r.Status -eq 201 -and $r.Data.role -eq "artist")
$initialArtistUserId = $r.Data.id
$newArtist.userId = $initialArtistUserId

$missingPhoto = @{
    name = "Missing Photo $rand"
    summary = "Artist profile summary"
}
$r = Invoke-Api POST "/api/artists" $missingPhoto -Token $adminToken
Check "Tu choi tao nghe si active thieu photo -> 400" ($r.Status -eq 400)

$missingSummary = @{
    name = "Missing Summary $rand"
    photo = "images/avatar/default.jpg"
}
$r = Invoke-Api POST "/api/artists" $missingSummary -Token $adminToken
Check "Tu choi tao nghe si active thieu summary -> 400" ($r.Status -eq 400)

$r = Invoke-Api POST "/api/artists" @{
    name = "Missing account $rand"
    photo = "images/avatar/default.jpg"
    summary = "Artist profile summary"
} -Token $adminToken
Check "Tu choi tao ho so nghe si chua co tai khoan -> 400" ($r.Status -eq 400)

$artistWithCustomerAccount = $newArtist.Clone()
$artistWithCustomerAccount.userId = $customerUserId
$r = Invoke-Api POST "/api/artists" $artistWithCustomerAccount -Token $adminToken
Check "Tu choi gan tai khoan customer cho ho so nghe si -> 400" ($r.Status -eq 400)

$artistWithUsedAccount = $newArtist.Clone()
$artistWithUsedAccount.userId = $kairoUserId
$r = Invoke-Api POST "/api/artists" $artistWithUsedAccount -Token $adminToken
Check "Tu choi tai khoan Artist da gan cho nghe si khac -> 409" ($r.Status -eq 409)

$r = Invoke-Api POST "/api/artists" $newArtist -Token $adminToken
Check "Admin them nghe si co tai khoan -> 201, co id va slug tu dong" (
    $r.Status -eq 201 -and $r.Data.id -gt 0 -and
    $r.Data.slug -eq "test-artist-$rand" -and $r.Data.userId -eq $initialArtistUserId
)
$newId = $r.Data.id

$r = Invoke-Api POST "/api/artists" $newArtist -Token $adminToken
Check "Them nghe si trung slug -> 409" ($r.Status -eq 409)

$r = Invoke-Api POST "/api/artists" @{ genre = "Pop" } -Token $adminToken
Check "Them nghe si thieu ten -> 400" ($r.Status -eq 400)

$r = Invoke-Api GET "/api/artists/test-artist-$rand"
Check "Nghe si vua them xem duoc theo slug -> 200" ($r.Status -eq 200 -and $r.Data.genre -eq "Pop")

$r = Invoke-Api GET "/api/artists"
Check "Danh sach nghe si gio co it nhat 4 nghe si" ($r.Status -eq 200 -and @($r.Data).Count -ge 4)

$r = Invoke-Api PUT "/api/artists/$newId" @{ name = "Test Artist Sua $rand"; slug = "test-artist-$rand"; genre = "Rock" } -Token $adminToken
Check "Tu choi cap nhat nghe si active khi thieu photo va summary -> 400" ($r.Status -eq 400)

$r = Invoke-Api PUT "/api/artists/$newId" @{ name = "Test Artist Sua $rand"; slug = "test-artist-$rand"; genre = "Rock"; photo = $newArtist.photo; summary = $newArtist.summary } -Token $adminToken
Check "Admin sua nghe si -> 200, ten moi, giu nguyen id" ($r.Status -eq 200 -and $r.Data.name -eq "Test Artist Sua $rand" -and $r.Data.id -eq $newId)

$r = Invoke-Api PUT "/api/artists/$newId" @{ name = "Hack" } -Token $token
Check "Khach hang sua nghe si -> 403" ($r.Status -eq 403)

$r = Invoke-Api PUT "/api/artists/99999" @{ name = "X" } -Token $adminToken
Check "Sua nghe si khong ton tai -> 404" ($r.Status -eq 404)

$r = Invoke-Api DELETE "/api/artists/$newId" -Token $token
Check "Khach hang xoa nghe si -> 403" ($r.Status -eq 403)

$r = Invoke-Api DELETE "/api/artists/$newId" -Token $adminToken
Check "Admin xoa nghe si -> 200" ($r.Status -eq 200)

$r = Invoke-Api GET "/api/artists/test-artist-$rand"
Check "Nghe si da xoa khong con -> 404" ($r.Status -eq 404)

$r = Invoke-Api DELETE "/api/artists/$newId" -Token $adminToken
Check "Xoa lai nghe si da xoa -> 404" ($r.Status -eq 404)

$r = Invoke-Api DELETE "/api/admin/users/$initialArtistUserId" -Token $adminToken
Check "Don dep: xoa tai khoan Artist thu nghiem -> 200" ($r.Status -eq 200)

# =====================================================
Write-Host ""
Write-Host "=== DANG NHAP NGHE SI ===" -ForegroundColor Cyan
# =====================================================

$r = Invoke-Api POST "/api/auth/login" @{ email = "kairo@owniverse.com"; password = "Artist123" }
Check "Nghe si KAIRO dang nhap -> 200, vai tro artist" ($r.Status -eq 200 -and $r.Data.user.role -eq "artist")
Check "Tai khoan nghe si co dung artistId va artistSlug KAIRO" ($r.Data.user.artistId -eq $kairoArtistId -and $r.Data.user.artistSlug -eq "kairo")
$artistToken = $r.Data.token

$r = Invoke-Api GET "/api/artists/me"
Check "Xem ho so nghe si khi chua dang nhap -> 401" ($r.Status -eq 401)

$r = Invoke-Api GET "/api/artists/me" -Token $token
Check "Khach hang xem ho so nghe si -> 403" ($r.Status -eq 403)

$r = Invoke-Api GET "/api/artists/me" -Token $adminToken
Check "Admin goi /api/artists/me -> 403 (chi danh cho nghe si)" ($r.Status -eq 403)

$r = Invoke-Api GET "/api/artists/me" -Token $artistToken
Check "Nghe si xem ho so cua minh -> 200, ra KAIRO" ($r.Status -eq 200 -and $r.Data.name -eq "KAIRO")
$origDescription = $r.Data.description
$origName = $r.Data.name
$origSlug = $r.Data.slug
$origRealName = $r.Data.realName
$origBirthDate = $r.Data.birthDate
$origDebutDate = $r.Data.debutDate
$origHometown = $r.Data.hometown
$origPhotos = @($r.Data.photos)
$origSocial = $r.Data.social
$updatedArtistName = "KAIRO Test $rand"
$updatedArtistSlug = "kairo-test-$rand"

$r = Invoke-Api PUT "/api/artists/me" @{
    description = "Mo ta thu nghiem $rand"
    name = $updatedArtistName
    slug = $updatedArtistSlug
    realName = "Nguyen Kairo $rand"
    birthDate = "1998-05-21"
    debutDate = "2020-03-15"
    hometown = "Da Nang"
    photos = @("https://images.example.com/artist-$rand-1.jpg", "images/avatar/default.jpg")
    social = @{
        facebook = "https://facebook.com/kairo-test"
        instagram = $origSocial.instagram
        youtube = $origSocial.youtube
        tiktok = $origSocial.tiktok
    }
} -Token $artistToken
Check "Nghe si sua mo ta -> 200, mo ta moi" ($r.Status -eq 200 -and $r.Data.description -eq "Mo ta thu nghiem $rand")
Check "Nghe si sua duoc ten va slug" ($r.Data.name -eq $updatedArtistName -and $r.Data.slug -eq $updatedArtistSlug)
Check "Luu day du thong tin ca nhan, mang xa hoi va thu vien anh" (
    $r.Data.realName -eq "Nguyen Kairo $rand" -and
    $r.Data.birthDate -eq "1998-05-21" -and $r.Data.debutDate -eq "2020-03-15" -and
    $r.Data.hometown -eq "Da Nang" -and @($r.Data.photos).Count -eq 2 -and
    $r.Data.social.facebook -eq "https://facebook.com/kairo-test"
)

$r = Invoke-Api PUT "/api/artists/me" @{ slug = "me" } -Token $artistToken
Check "Tu choi slug dung danh rieng -> 400" ($r.Status -eq 400)

$r = Invoke-Api PUT "/api/artists/me" @{ slug = "rhea" } -Token $artistToken
Check "Tu choi slug da duoc nghe si khac su dung -> 409" ($r.Status -eq 409)

$r = Invoke-Api GET "/api/artists/$updatedArtistSlug"
Check "Trang cong khai thay doi slug va mo ta moi" ($r.Status -eq 200 -and $r.Data.description -eq "Mo ta thu nghiem $rand")
Check "Cac phan khac cua ho so van con (5 dau an)" (@($r.Data.information).Count -eq 5)
Check "Trang cong khai nhan cac truong profile va gallery moi" (
    $r.Data.realName -eq "Nguyen Kairo $rand" -and
    $r.Data.social.facebook -eq "https://facebook.com/kairo-test" -and
    @($r.Data.photos).Count -eq 2
)

$r = Invoke-Api PUT "/api/artists/me" @{
    description = $origDescription
    name = $origName
    slug = $origSlug
    realName = $origRealName
    birthDate = $origBirthDate
    debutDate = $origDebutDate
    hometown = $origHometown
    photos = $origPhotos
    social = $origSocial
} -Token $artistToken
Check "Khoi phuc ho so ban dau -> 200" (
    $r.Status -eq 200 -and $r.Data.description -eq $origDescription -and
    $r.Data.name -eq $origName -and $r.Data.slug -eq $origSlug
)

$r = Invoke-Api PUT "/api/artists/me" @{ description = "x" } -Token $token
Check "Khach hang sua ho so nghe si -> 403" ($r.Status -eq 403)

$r = Invoke-Api POST "/api/artists" @{ name = "Hack $rand" } -Token $artistToken
Check "Nghe si them nghe si khac -> 403" ($r.Status -eq 403)

$r = Invoke-Api GET "/api/admin/users" -Token $artistToken
Check "Nghe si vao API quan tri -> 403" ($r.Status -eq 403)

# =====================================================
Write-Host ""
Write-Host "=== QUAN TRI: TAI KHOAN ===" -ForegroundColor Cyan
# =====================================================

$adminId = $admin.Data.user.id

$r = Invoke-Api GET "/api/admin/users"
Check "Danh sach tai khoan khi chua dang nhap -> 401" ($r.Status -eq 401)

$r = Invoke-Api GET "/api/admin/users" -Token $token
Check "Khach hang xem danh sach tai khoan -> 403" ($r.Status -eq 403)

$r = Invoke-Api GET "/api/admin/users" -Token $adminToken
Check "Admin xem danh sach tai khoan -> 200, it nhat 6 tai khoan" ($r.Status -eq 200 -and @($r.Data).Count -ge 6)
$leak = @($r.Data | Where-Object { $null -ne $_.password })
Check "Danh sach tai khoan khong tra ve mat khau" ($leak.Count -eq 0)

$r = Invoke-Api GET "/api/admin/users?role=artist" -Token $adminToken
$wrong = @($r.Data | Where-Object { $_.role -ne "artist" })
Check "Loc theo vai tro artist -> it nhat 3, deu la artist" (@($r.Data).Count -ge 3 -and $wrong.Count -eq 0)

$r = Invoke-Api GET "/api/admin/users?q=kairo" -Token $adminToken
Check "Tim tai khoan theo tu khoa 'kairo' -> co ket qua" (@($r.Data).Count -ge 1)

$newUserEmail = "artist$rand@owniverse.com"
$r = Invoke-Api POST "/api/admin/users" @{ fullName = "Nghe si Test"; email = $newUserEmail; password = "Artist12345"; role = "artist" } -Token $token
Check "Khach hang tao tai khoan -> 403" ($r.Status -eq 403)

$r = Invoke-Api POST "/api/admin/users" @{ fullName = "Nghe si Test"; email = $newUserEmail; password = "Artist12345"; role = "artist" } -Token $adminToken
Check "Admin tao tai khoan artist -> 201" ($r.Status -eq 201 -and $r.Data.role -eq "artist" -and $r.Data.status -eq "active")
$newUserId = $r.Data.id

$r = Invoke-Api POST "/api/admin/users" @{ fullName = "Trung"; email = $newUserEmail; password = "Artist12345" } -Token $adminToken
Check "Tao tai khoan trung email -> 409" ($r.Status -eq 409)

$r = Invoke-Api POST "/api/admin/users" @{ fullName = "Sai"; email = "role$rand@gmail.com"; password = "Artist12345"; role = "superman" } -Token $adminToken
Check "Tao tai khoan vai tro khong hop le -> 400" ($r.Status -eq 400)

$r = Invoke-Api POST "/api/admin/users" @{ fullName = "Ngan"; email = "short$rand@gmail.com"; password = "123" } -Token $adminToken
Check "Tao tai khoan mat khau qua ngan -> 400" ($r.Status -eq 400)

$r = Invoke-Api GET "/api/admin/users/$newUserId" -Token $adminToken
Check "Xem 1 tai khoan -> 200, dung email" ($r.Status -eq 200 -and $r.Data.email -eq $newUserEmail)

$r = Invoke-Api GET "/api/admin/users/99999" -Token $adminToken
Check "Xem tai khoan khong ton tai -> 404" ($r.Status -eq 404)

$r = Invoke-Api PUT "/api/admin/users/$newUserId" @{ fullName = "Doi Ten $rand"; phone = "0911111111" } -Token $adminToken
Check "Admin sua ten va so dien thoai -> 200" ($r.Status -eq 200 -and $r.Data.fullName -eq "Doi Ten $rand" -and $r.Data.phone -eq "0911111111")
Check "Sua tai khoan khong lam mat vai tro cu (artist)" ($r.Data.role -eq "artist")

$r = Invoke-Api PUT "/api/admin/users/$newUserId" @{ email = "customer@owniverse.com" } -Token $adminToken
Check "Doi sang email da co nguoi dung -> 409" ($r.Status -eq 409)

$r = Invoke-Api PUT "/api/admin/users/$newUserId" @{ role = "superman" } -Token $adminToken
Check "Doi sang vai tro khong hop le -> 400" ($r.Status -eq 400)

# ----- Lien ket tai khoan nghe si -----
$linkArtist = Invoke-Api POST "/api/artists" @{
    userId = $newUserId
    name = "Link Artist $rand"
    genre = "Indie"
    photo = "images/avatar/default.jpg"
    summary = "Ho so nghe si lien ket duoc tao boi kiem thu API."
} -Token $adminToken
$linkId = $linkArtist.Data.id
Check "Tao nghe si kem tai khoan lien ket -> 201" ($linkArtist.Status -eq 201 -and $linkArtist.Data.userId -eq $newUserId)

$r = Invoke-Api PUT "/api/admin/artists/$linkId/account" @{ userId = $newUserId } -Token $token
Check "Khach hang gan tai khoan cho nghe si -> 403" ($r.Status -eq 403)

$r = Invoke-Api PUT "/api/admin/artists/$linkId/account" @{ userId = $customerUserId } -Token $adminToken
Check "Gan tai khoan khong phai artist -> 400" ($r.Status -eq 400)

$r = Invoke-Api PUT "/api/admin/artists/$linkId/account" @{ userId = 99999 } -Token $adminToken
Check "Gan tai khoan khong ton tai -> 404" ($r.Status -eq 404)

$r = Invoke-Api PUT "/api/admin/artists/99999/account" @{ userId = $newUserId } -Token $adminToken
Check "Gan cho nghe si khong ton tai -> 404" ($r.Status -eq 404)

$r = Invoke-Api PUT "/api/admin/artists/$linkId/account" @{ userId = $kairoUserId } -Token $adminToken
Check "Gan tai khoan dang lien ket voi nghe si khac (KAIRO) -> 409" ($r.Status -eq 409)

$r = Invoke-Api PUT "/api/admin/artists/$linkId/account" @{ userId = $newUserId } -Token $adminToken
Check "Admin gan tai khoan cho nghe si -> 200, userId dung" ($r.Status -eq 200 -and $r.Data.userId -eq $newUserId)

$r = Invoke-Api PUT "/api/admin/artists/$linkId/account" @{ userId = $null } -Token $adminToken
Check "Admin khong the go lien ket khi ho so nghe si con ton tai -> 409" ($r.Status -eq 409)

$r = Invoke-Api POST "/api/auth/login" @{ email = $newUserEmail; password = "Artist12345" }
Check "Tai khoan vua gan dang nhap duoc, co artistId" ($r.Status -eq 200 -and $r.Data.user.artistId -eq $linkId)
$newUserToken = $r.Data.token

$r = Invoke-Api GET "/api/artists/me" -Token $newUserToken
Check "Nghe si moi xem ho so cua minh -> 200" ($r.Status -eq 200 -and $r.Data.id -eq $linkId)

# ----- Khoa / mo khoa -----
$r = Invoke-Api PUT "/api/admin/users/$newUserId/status" @{ status = "locked" } -Token $token
Check "Khach hang khoa tai khoan -> 403" ($r.Status -eq 403)

$r = Invoke-Api PUT "/api/admin/users/$newUserId/status" @{ status = "abc" } -Token $adminToken
Check "Trang thai khong hop le -> 400" ($r.Status -eq 400)

$r = Invoke-Api PUT "/api/admin/users/$newUserId/status" @{ status = "locked" } -Token $adminToken
Check "Admin khoa tai khoan -> 200, status locked" ($r.Status -eq 200 -and $r.Data.user.status -eq "locked")

$r = Invoke-Api GET "/api/users/me" -Token $newUserToken
Check "Phien dang nhap cua tai khoan bi khoa bi huy -> 401" ($r.Status -eq 401)

$r = Invoke-Api POST "/api/auth/login" @{ email = $newUserEmail; password = "Artist12345" }
Check "Tai khoan bi khoa khong dang nhap duoc -> 403" ($r.Status -eq 403)

$r = Invoke-Api PUT "/api/admin/users/$newUserId/status" @{ status = "active" } -Token $adminToken
Check "Admin mo khoa -> 200, status active" ($r.Status -eq 200 -and $r.Data.user.status -eq "active")

$r = Invoke-Api POST "/api/auth/login" @{ email = $newUserEmail; password = "Artist12345" }
Check "Mo khoa xong dang nhap lai duoc -> 200" ($r.Status -eq 200 -and [bool]$r.Data.token)

# ----- Tu bao ve -----
$r = Invoke-Api PUT "/api/admin/users/$adminId/status" @{ status = "locked" } -Token $adminToken
Check "Admin tu khoa minh -> 400" ($r.Status -eq 400)

$r = Invoke-Api DELETE "/api/admin/users/$adminId" -Token $adminToken
Check "Admin tu xoa minh -> 400" ($r.Status -eq 400)

$r = Invoke-Api PUT "/api/admin/users/$adminId" @{ role = "customer" } -Token $adminToken
Check "Admin tu ha quyen minh -> 400" ($r.Status -eq 400)

$r = Invoke-Api GET "/api/users/me" -Token $adminToken
Check "Admin van con quyen sau cac thao tac tren" ($r.Status -eq 200 -and $r.Data.role -eq "admin")

# ----- Dat lai mat khau -----
$r = Invoke-Api PUT "/api/admin/users/$newUserId/password" @{ newPassword = "123" } -Token $adminToken
Check "Dat lai mat khau qua ngan -> 400" ($r.Status -eq 400)

$r = Invoke-Api PUT "/api/admin/users/$newUserId/password" @{ newPassword = "MatKhauMoi123" } -Token $adminToken
Check "Admin dat lai mat khau -> 200" ($r.Status -eq 200)

$r = Invoke-Api POST "/api/auth/login" @{ email = $newUserEmail; password = "Artist12345" }
Check "Dang nhap bang mat khau cu -> 401" ($r.Status -eq 401)

$r = Invoke-Api POST "/api/auth/login" @{ email = $newUserEmail; password = "MatKhauMoi123" }
Check "Dang nhap bang mat khau moi -> 200" ($r.Status -eq 200)

# ----- Khong doi vai tro khi tai khoan con lien ket nghe si -----
$r = Invoke-Api PUT "/api/admin/users/$newUserId" @{ role = "customer" } -Token $adminToken
Check "Khong ha role khi tai khoan con lien ket nghe si -> 409" ($r.Status -eq 409)

$r = Invoke-Api GET "/api/artists/$linkId"
Check "Lien ket nghe si duoc giu nguyen sau khi tu choi ha role" ($r.Status -eq 200 -and $r.Data.userId -eq $newUserId)

# ----- Xoa -----
$r = Invoke-Api DELETE "/api/admin/users/$newUserId" -Token $token
Check "Khach hang xoa tai khoan -> 403" ($r.Status -eq 403)

$r = Invoke-Api DELETE "/api/admin/users/$newUserId" -Token $adminToken
Check "Admin khong the xoa tai khoan con lien ket nghe si -> 409" ($r.Status -eq 409)

$r = Invoke-Api GET "/api/admin/users/$newUserId" -Token $adminToken
Check "Tai khoan van con sau khi tu choi xoa -> 200" ($r.Status -eq 200 -and $r.Data.id -eq $newUserId)

$r = Invoke-Api POST "/api/auth/login" @{ email = $newUserEmail; password = "MatKhauMoi123" }
Check "Tai khoan van dang nhap duoc truoc khi xoa ho so nghe si -> 200" ($r.Status -eq 200)

$r = Invoke-Api DELETE "/api/artists/$linkId" -Token $adminToken
Check "Don dep: xoa nghe si thu nghiem -> 200" ($r.Status -eq 200)

$r = Invoke-Api DELETE "/api/admin/users/$newUserId" -Token $adminToken
Check "Admin xoa tai khoan sau khi xoa ho so nghe si -> 200" ($r.Status -eq 200)

$r = Invoke-Api GET "/api/admin/users/$newUserId" -Token $adminToken
Check "Tai khoan da xoa khong con -> 404" ($r.Status -eq 404)

$r = Invoke-Api POST "/api/auth/login" @{ email = $newUserEmail; password = "MatKhauMoi123" }
Check "Tai khoan da xoa khong dang nhap duoc -> 401" ($r.Status -eq 401)

# =====================================================
Write-Host ""
Write-Host "=== QUAN TRI: DANH MUC ===" -ForegroundColor Cyan
# =====================================================

$r = Invoke-Api GET "/api/admin/categories"
Check "Danh muc khi chua dang nhap -> 401" ($r.Status -eq 401)

$r = Invoke-Api GET "/api/admin/categories" -Token $token
Check "Khach hang xem danh muc quan tri -> 403" ($r.Status -eq 403)

$r = Invoke-Api GET "/api/admin/categories" -Token $adminToken
Check "Admin xem danh muc -> 200, it nhat 3 danh muc co productCount" ($r.Status -eq 200 -and @($r.Data).Count -ge 3 -and $null -ne @($r.Data)[0].productCount)
$testCategory = @($r.Data | Select-Object -First 1)[0]
$testCategoryId = $testCategory.id
$testCategorySlug = $testCategory.slug
$categoryInUseId = (@($r.Data | Where-Object { $_.productCount -gt 0 } | Select-Object -First 1)[0]).id

$r = Invoke-Api POST "/api/admin/categories" @{ name = "Danh muc test $rand" } -Token $adminToken
Check "Admin them danh muc -> 201, slug tu dong" ($r.Status -eq 201 -and $r.Data.slug -eq "danh-muc-test-$rand")
$catId = $r.Data.id

$r = Invoke-Api POST "/api/admin/categories" @{ name = "Danh muc test $rand" } -Token $adminToken
Check "Them danh muc trung -> 409" ($r.Status -eq 409)

$r = Invoke-Api POST "/api/admin/categories" @{ slug = "abc" } -Token $adminToken
Check "Them danh muc thieu ten -> 400" ($r.Status -eq 400)

$r = Invoke-Api POST "/api/admin/categories" @{ name = "Hack" } -Token $token
Check "Khach hang them danh muc -> 403" ($r.Status -eq 403)

$r = Invoke-Api PUT "/api/admin/categories/$catId" @{ name = "Ten moi $rand" } -Token $adminToken
Check "Admin sua ten danh muc -> 200, giu slug" ($r.Status -eq 200 -and $r.Data.name -eq "Ten moi $rand" -and $r.Data.slug -eq "danh-muc-test-$rand")

$r = Invoke-Api PUT "/api/admin/categories/$catId" @{ slug = $testCategorySlug } -Token $adminToken
Check "Doi slug trung danh muc khac -> 409" ($r.Status -eq 409)

$r = Invoke-Api PUT "/api/admin/categories/99999" @{ name = "X" } -Token $adminToken
Check "Sua danh muc khong ton tai -> 404" ($r.Status -eq 404)

$r = Invoke-Api DELETE "/api/admin/categories/$categoryInUseId" -Token $adminToken
Check "Xoa danh muc con san pham -> 409" ($r.Status -eq 409)

$r = Invoke-Api DELETE "/api/admin/categories/$catId" -Token $adminToken
Check "Xoa danh muc rong -> 200" ($r.Status -eq 200)

$r = Invoke-Api DELETE "/api/admin/categories/$catId" -Token $adminToken
Check "Xoa lai danh muc da xoa -> 404" ($r.Status -eq 404)

# =====================================================
Write-Host ""
Write-Host "=== QUAN TRI: SAN PHAM (hang hoa) ===" -ForegroundColor Cyan
# =====================================================

$r = Invoke-Api GET "/api/admin/products"
Check "Danh sach san pham khi chua dang nhap -> 401" ($r.Status -eq 401)

$r = Invoke-Api GET "/api/admin/products" -Token $token
Check "Khach hang xem san pham quan tri -> 403" ($r.Status -eq 403)

$r = Invoke-Api GET "/api/admin/products" -Token $adminToken
Check "Admin xem san pham -> 200, co san pham trong database" ($r.Status -eq 200 -and @($r.Data).Count -ge 13)
$baseCount = @($r.Data).Count
$bad = @($r.Data | Where-Object { -not $_.artistName -or -not $_.categoryName -or $null -eq $_.totalStock })
Check "Moi san pham co ten nghe si, ten danh muc, tong ton kho" ($bad.Count -eq 0)

$r = Invoke-Api GET "/api/admin/products?artistId=$kairoArtistId" -Token $adminToken
$wrong = @($r.Data | Where-Object { $_.artistId -ne $kairoArtistId })
Check "Loc theo nghe si KAIRO -> san pham deu thuoc dung nghe si" (@($r.Data).Count -ge 1 -and $wrong.Count -eq 0)

$r = Invoke-Api GET "/api/admin/products?q=hoodie" -Token $adminToken
Check "Tim 'hoodie' -> co ket qua" (@($r.Data).Count -ge 1)

$r = Invoke-Api GET "/api/admin/products?q=ao%20thun" -Token $adminToken
Check "Tim 'ao thun' (khong dau) ra duoc 'Ao thun' co dau" (@($r.Data).Count -ge 1)

$r = Invoke-Api GET "/api/admin/products/1" -Token $adminToken
Check "Xem 1 san pham -> 200, co bien the" ($r.Status -eq 200 -and @($r.Data.variants).Count -ge 1)

$r = Invoke-Api GET "/api/admin/products/99999" -Token $adminToken
Check "Xem san pham khong ton tai -> 404" ($r.Status -eq 404)

# ----- Them san pham: kiem tra loi -----
$goodProduct = @{ name = "Test SP $rand"; description = "San pham thu nghiem"; price = 123000; artistId = $kairoArtistId; categoryId = $testCategoryId }

$r = Invoke-Api POST "/api/admin/products" $goodProduct -Token $token
Check "Khach hang them san pham -> 403" ($r.Status -eq 403)

$r = Invoke-Api POST "/api/admin/products" @{ price = 1000; artistId = $kairoArtistId; categoryId = $testCategoryId } -Token $adminToken
Check "Them san pham thieu ten -> 400" ($r.Status -eq 400)

$r = Invoke-Api POST "/api/admin/products" @{ name = "A"; price = 0; artistId = $kairoArtistId; categoryId = $testCategoryId } -Token $adminToken
Check "Them san pham gia = 0 -> 400" ($r.Status -eq 400)

$r = Invoke-Api POST "/api/admin/products" @{ name = "A"; price = 1000; artistId = 999; categoryId = $testCategoryId } -Token $adminToken
Check "Them san pham nghe si khong ton tai -> 400" ($r.Status -eq 400)

$r = Invoke-Api POST "/api/admin/products" @{ name = "A"; price = 1000; artistId = $kairoArtistId; categoryId = 999 } -Token $adminToken
Check "Them san pham danh muc khong ton tai -> 400" ($r.Status -eq 400)

$r = Invoke-Api POST "/api/admin/products" @{ name = "A"; price = 1000; artistId = $kairoArtistId; categoryId = $testCategoryId; status = "abc" } -Token $adminToken
Check "Them san pham trang thai sai -> 400" ($r.Status -eq 400)

$r = Invoke-Api GET "/api/admin/products" -Token $adminToken
Check "Cac lan them loi khong tao ra san pham nao" (@($r.Data).Count -eq $baseCount)

# ----- Them san pham: thanh cong -----
$withVariants = $goodProduct.Clone()
$withVariants.variants = @(
    @{ sku = "TST-$rand-M"; name = "Size M"; stock = 5 },
    @{ sku = "TST-$rand-L"; name = "Size L"; stock = 7 }
)
$r = Invoke-Api POST "/api/admin/products" $withVariants -Token $adminToken
Check "Admin them san pham co 2 bien the -> 201" ($r.Status -eq 201 -and $r.Data.id -gt 0 -and @($r.Data.variants).Count -eq 2)
Check "Tong ton kho = 12, trang thai active" ($r.Data.totalStock -eq 12 -and $r.Data.status -eq "active")
Check "Co ten nghe si KAIRO va ten danh muc" ($r.Data.artistName -eq "KAIRO" -and [bool]$r.Data.categoryName)
$prodId = $r.Data.id
$variantM = @($r.Data.variants)[0].id
$variantL = @($r.Data.variants)[1].id

$r = Invoke-Api POST "/api/admin/products" @{ name = "Trung SKU $rand"; price = 1000; artistId = $kairoArtistId; categoryId = $testCategoryId; variants = @(@{ sku = "TST-$rand-M"; name = "X"; stock = 1 }) } -Token $adminToken
Check "Them san pham trung SKU -> 409" ($r.Status -eq 409)

$r = Invoke-Api GET "/api/admin/products?q=Trung SKU $rand" -Token $adminToken
Check "San pham them loi (trung SKU) khong bi luu lai" (@($r.Data).Count -eq 0)

$noVariant = Invoke-Api POST "/api/admin/products" @{ name = "Khong bien the $rand"; price = 50000; artistId = $rheaArtistId; categoryId = $testCategoryId } -Token $adminToken
Check "Them san pham khong gui bien the -> 201, tu tao 1 bien the" ($noVariant.Status -eq 201 -and @($noVariant.Data.variants).Count -eq 1 -and $noVariant.Data.totalStock -eq 0)
$prod2Id = $noVariant.Data.id
$prod2Variant = @($noVariant.Data.variants)[0].id

# ----- Sua san pham -----
$r = Invoke-Api PUT "/api/admin/products/$prodId" @{ price = 150000; status = "hidden" } -Token $adminToken
Check "Admin sua gia va an san pham -> 200" ($r.Status -eq 200 -and $r.Data.price -eq 150000 -and $r.Data.status -eq "hidden")
Check "Cac truong khong gui van giu nguyen (ten, nghe si)" ($r.Data.name -eq "Test SP $rand" -and $r.Data.artistId -eq $kairoArtistId)

$r = Invoke-Api PUT "/api/admin/products/$prodId" @{ price = -5 } -Token $adminToken
Check "Sua gia am -> 400" ($r.Status -eq 400)

$r = Invoke-Api PUT "/api/admin/products/$prodId" @{ name = "Doi ten"; price = -5 } -Token $adminToken
Check "Sua loi (gia am) khong lam doi ten (khong sua nua chung)" ($r.Status -eq 400)

$r = Invoke-Api GET "/api/admin/products/$prodId" -Token $adminToken
Check "San pham van giu ten va gia cu sau lan sua loi" ($r.Data.name -eq "Test SP $rand" -and $r.Data.price -eq 150000)

$r = Invoke-Api PUT "/api/admin/products/$prodId" @{ categoryId = 999 } -Token $adminToken
Check "Sua sang danh muc khong ton tai -> 400" ($r.Status -eq 400)

$r = Invoke-Api PUT "/api/admin/products/$prodId" @{ name = "Hack" } -Token $token
Check "Khach hang sua san pham -> 403" ($r.Status -eq 403)

$r = Invoke-Api PUT "/api/admin/products/99999" @{ name = "X" } -Token $adminToken
Check "Sua san pham khong ton tai -> 404" ($r.Status -eq 404)

$r = Invoke-Api GET "/api/admin/products?status=hidden" -Token $adminToken
$found = @($r.Data | Where-Object { $_.id -eq $prodId })
Check "Loc status=hidden thay san pham vua an" ($found.Count -eq 1)

# ----- Bien the va ton kho -----
$r = Invoke-Api POST "/api/admin/products/$prodId/variants" @{ sku = "TST-$rand-XL"; name = "Size XL"; stock = 3 } -Token $adminToken
Check "Them bien the XL -> 201, co 3 bien the, ton kho 15" ($r.Status -eq 201 -and @($r.Data.variants).Count -eq 3 -and $r.Data.totalStock -eq 15)

$r = Invoke-Api POST "/api/admin/products/$prodId/variants" @{ sku = "TST-$rand-XL"; name = "Trung"; stock = 1 } -Token $adminToken
Check "Them bien the trung SKU -> 409" ($r.Status -eq 409)

$r = Invoke-Api POST "/api/admin/products/$prodId/variants" @{ sku = "TST-$rand-NEG"; name = "Am"; stock = -1 } -Token $adminToken
Check "Them bien the ton kho am -> 400" ($r.Status -eq 400)

$r = Invoke-Api POST "/api/admin/products/99999/variants" @{ sku = "ZZZ"; name = "X"; stock = 1 } -Token $adminToken
Check "Them bien the cho san pham khong ton tai -> 404" ($r.Status -eq 404)

$r = Invoke-Api PUT "/api/admin/products/$prodId/variants/$variantM" @{ stock = 20 } -Token $adminToken
Check "Cap nhat ton kho Size M = 20 -> 200, tong ton kho 30" ($r.Status -eq 200 -and $r.Data.totalStock -eq 30)

$r = Invoke-Api PUT "/api/admin/products/$prodId/variants/$variantM" @{ stock = -1 } -Token $adminToken
Check "Cap nhat ton kho am -> 400" ($r.Status -eq 400)

$r = Invoke-Api PUT "/api/admin/products/$prodId/variants/$variantM" @{ sku = "TST-$rand-L" } -Token $adminToken
Check "Doi SKU trung bien the khac -> 409" ($r.Status -eq 409)

$r = Invoke-Api PUT "/api/admin/products/$prodId/variants/99999" @{ stock = 1 } -Token $adminToken
Check "Sua bien the khong ton tai -> 404" ($r.Status -eq 404)

$r = Invoke-Api PUT "/api/admin/products/$prodId/variants/$variantM" @{ stock = 1 } -Token $token
Check "Khach hang sua ton kho -> 403" ($r.Status -eq 403)

$r = Invoke-Api DELETE "/api/admin/products/$prodId/variants/$variantL" -Token $adminToken
Check "Xoa bien the Size L -> 200, con 2 bien the" ($r.Status -eq 200 -and @($r.Data.variants).Count -eq 2)

$r = Invoke-Api DELETE "/api/admin/products/$prod2Id/variants/$prod2Variant" -Token $adminToken
Check "Xoa bien the cuoi cung cua san pham -> 409" ($r.Status -eq 409)

# ----- Rang buoc voi nghe si -----
$r = Invoke-Api DELETE "/api/artists/$kairoArtistId" -Token $adminToken
Check "Xoa nghe si con san pham -> 409" ($r.Status -eq 409)

$r = Invoke-Api GET "/api/artists/$kairoArtistId"
Check "KAIRO van con sau khi xoa that bai" ($r.Status -eq 200)

# ----- Xoa san pham -----
$r = Invoke-Api DELETE "/api/admin/products/$prodId" -Token $token
Check "Khach hang xoa san pham -> 403" ($r.Status -eq 403)

$r = Invoke-Api DELETE "/api/admin/products/$prodId" -Token $adminToken
Check "Admin xoa san pham -> 200" ($r.Status -eq 200)

$r = Invoke-Api DELETE "/api/admin/products/$prod2Id" -Token $adminToken
Check "Don dep: xoa san pham thu nghiem thu 2 -> 200" ($r.Status -eq 200)

$r = Invoke-Api GET "/api/admin/products/$prodId" -Token $adminToken
Check "San pham da xoa khong con -> 404" ($r.Status -eq 404)

$r = Invoke-Api DELETE "/api/admin/products/$prodId" -Token $adminToken
Check "Xoa lai san pham da xoa -> 404" ($r.Status -eq 404)

$r = Invoke-Api GET "/api/admin/products" -Token $adminToken
Check "Sau khi don dep, so san pham tro ve nhu ban dau" (@($r.Data).Count -eq $baseCount)

# =====================================================
Write-Host ""
Write-Host "=== SAN PHAM, GIO HANG VA DON HANG ===" -ForegroundColor Cyan
# =====================================================

$hoodieAdmin = Invoke-Api GET "/api/admin/products/4" -Token $adminToken
$hoodieVariantId = @($hoodieAdmin.Data.variants)[0].id
$stockSetup = Invoke-Api PUT "/api/admin/products/4/variants/$hoodieVariantId" @{ stock = 50 } -Token $adminToken
Check "Tao ton kho test cho hoodie trong database" ($stockSetup.Status -eq 200 -and $stockSetup.Data.totalStock -eq 50)

$r = Invoke-Api GET "/api/products"
Check "Danh sach san pham cong khai -> 200, co san pham" ($r.Status -eq 200 -and @($r.Data).Count -ge 13)
$hoodie = @($r.Data | Where-Object { $_.id -eq 4 })[0]
Check "San pham cong khai co gia, nghe si, anh, bien the va ton kho" (
    $null -ne $hoodie -and $hoodie.price -eq 900000 -and $hoodie.artist -eq "KAIRO" -and
    [bool]$hoodie.image -and @($hoodie.variants).Count -ge 1 -and $hoodie.stock -gt 0
)

$r = Invoke-Api GET "/api/products?q=hoodie&artistId=$kairoArtistId"
Check "Tim kiem va loc san pham theo nghe si -> 200, dung san pham" (
    @($r.Data).Count -eq 1 -and @($r.Data)[0].id -eq 4
)

$r = Invoke-Api GET "/api/products?minPrice=500000&maxPrice=1000000&sort=price-asc"
$wrong = @($r.Data | Where-Object { $_.price -lt 500000 -or $_.price -gt 1000000 })
Check "Loc khoang gia va sap xep -> chi tra san pham hop le" ($r.Status -eq 200 -and $wrong.Count -eq 0)

$r = Invoke-Api GET "/api/products?minPrice=1000000&maxPrice=500000"
Check "Khoang gia khong hop le -> 400" ($r.Status -eq 400)

$r = Invoke-Api GET "/api/products/99999"
Check "Chi tiet san pham khong ton tai -> 404" ($r.Status -eq 404)

$r = Invoke-Api GET "/api/cart"
Check "Xem gio hang khi chua dang nhap -> 401" ($r.Status -eq 401)

$shopperLogin = Invoke-Api POST "/api/auth/login" @{ email = "customer@owniverse.com"; password = "Customer123" }
$shopperToken = $shopperLogin.Data.token
Check "Dang nhap khach hang de thu nghiem gio hang" ($shopperLogin.Status -eq 200 -and [bool]$shopperToken)

$r = Invoke-Api POST "/api/cart/items" @{ productId = 4; quantity = 60 } -Token $shopperToken
Check "Them so luong vuot ton kho -> 409" ($r.Status -eq 409)

$r = Invoke-Api POST "/api/cart/items" @{ productId = 4; quantity = 2 } -Token $shopperToken
Check "Them hoodie vao gio -> 201, dung so luong va tam tinh" (
    $r.Status -eq 201 -and @($r.Data.items).Count -eq 1 -and
    @($r.Data.items)[0].quantity -eq 2 -and $r.Data.subtotal -eq 1800000
)
$hoodieVariantId = @($r.Data.items)[0].variantId

$r = Invoke-Api GET "/api/cart" -Token $shopperToken
Check "Doc lai gio hang -> co hoodie da them" (@($r.Data.items).Count -eq 1 -and $r.Data.totalQuantity -eq 2)

$r = Invoke-Api PUT "/api/cart/items/$hoodieVariantId" @{ quantity = 0 } -Token $shopperToken
Check "Cap nhat gio voi so luong khong hop le -> 400" ($r.Status -eq 400)

$r = Invoke-Api PUT "/api/cart/items/$hoodieVariantId" @{ quantity = 3 } -Token $shopperToken
Check "Cap nhat so luong gio -> 200, tinh lai tam tinh" (
    $r.Status -eq 200 -and @($r.Data.items)[0].quantity -eq 3 -and $r.Data.subtotal -eq 2700000
)

$r = Invoke-Api POST "/api/orders" @{ receiverName = ""; receiverPhone = ""; shippingAddress = "" } -Token $shopperToken
Check "Tao don thieu thong tin nguoi nhan -> 400, giu gio hang" ($r.Status -eq 400)

$r = Invoke-Api POST "/api/orders" @{
    receiverName = "Khach Owniverse"
    receiverPhone = "0901234567"
    shippingAddress = "12 Nguyen Hue, Quan 1, TP.HCM"
    note = "Giao gio hanh chinh"
} -Token $shopperToken
Check "Dat hang thanh cong -> 201, tong tien tinh tu backend" (
    $r.Status -eq 201 -and [bool]$r.Data.code -and $r.Data.totalAmount -eq 2700000 -and
    $r.Data.status -eq "Pending"
)
$orderId = $r.Data.id

$r = Invoke-Api GET "/api/orders" -Token $shopperToken
$foundOrder = @($r.Data | Where-Object { $_.id -eq $orderId })
Check "Xem danh sach don hang cua minh -> co don vua tao" ($foundOrder.Count -eq 1)

$r = Invoke-Api GET "/api/orders/$orderId" -Token $shopperToken
Check "Xem chi tiet don -> co thong tin nguoi nhan va san pham" (
    $r.Status -eq 200 -and $r.Data.receiverName -eq "Khach Owniverse" -and
    @($r.Data.items).Count -eq 1 -and @($r.Data.items)[0].quantity -eq 3
)

$r = Invoke-Api GET "/api/orders/$orderId" -Token $token
Check "Tai khoan khac khong xem duoc don -> 404" ($r.Status -eq 404)

$r = Invoke-Api GET "/api/cart" -Token $shopperToken
Check "Tao don thanh cong lam trong gio hang" ($r.Status -eq 200 -and @($r.Data.items).Count -eq 0 -and $r.Data.subtotal -eq 0)

$r = Invoke-Api POST "/api/orders" @{
    receiverName = "Khach Owniverse"
    receiverPhone = "0901234567"
    shippingAddress = "12 Nguyen Hue, Quan 1, TP.HCM"
} -Token $shopperToken
Check "Khong tao duoc don khi gio trong -> 409" ($r.Status -eq 409)

$r = Invoke-Api GET "/api/products/4"
Check "Dat hang tru ton kho -> ton kho giam chinh xac" ($r.Status -eq 200 -and $r.Data.stock -eq ($hoodie.stock - 3))

# =====================================================
Write-Host ""
Write-Host "=== THONG KE ADMIN ===" -ForegroundColor Cyan
# =====================================================

$statsPaths = @(
    "/api/admin/stats/dashboard?days=30",
    "/api/admin/stats/orders?days=30",
    "/api/admin/stats/products",
    "/api/admin/stats/categories",
    "/api/admin/stats/artists?days=30",
    "/api/admin/stats/users?days=30",
    "/api/admin/stats/promotions",
    "/api/admin/stats/news"
)
foreach ($statsPath in $statsPaths) {
    $r = Invoke-Api GET $statsPath
    Check "Thong ke $statsPath chua dang nhap -> 401" ($r.Status -eq 401)

    $r = Invoke-Api GET $statsPath -Token $token
    Check "Thong ke $statsPath voi tai khoan khong phai admin -> 403" ($r.Status -eq 403)

    $r = Invoke-Api GET $statsPath -Token $adminToken
    Check "Thong ke $statsPath voi admin -> 200" ($r.Status -eq 200 -and $null -ne $r.Data)
}

$r = Invoke-Api GET "/api/admin/stats/dashboard?days=5" -Token $adminToken
Check "Thong ke dashboard voi days=5 -> 400" ($r.Status -eq 400)

$r = Invoke-Api GET "/api/admin/stats/dashboard?days=30" -Token $adminToken
Check "Dashboard tra ve KPI va mang chuoi ngay" (
    $r.Status -eq 200 -and
    $null -ne $r.Data.revenue -and
    $null -ne $r.Data.trend -and
    @($r.Data.trend).Count -eq 30
)

# =====================================================
Write-Host ""
$total = $script:pass + $script:fail
if ($script:fail -eq 0) {
    Write-Host "KET QUA: $($script:pass)/$total dat. API hoat dong day du." -ForegroundColor Green
}
else {
    Write-Host "KET QUA: $($script:pass)/$total dat, $($script:fail) LOI (xem cac dong FAIL o tren)." -ForegroundColor Red
    exit 1
}