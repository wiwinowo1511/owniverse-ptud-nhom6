using Dapper;
using Npgsql;
using System.Text.Json;
using OwniverseApi;

public sealed class CommunityRepository(string connectionString)
{
    public async Task<List<object>> GetCommunitiesAsync(int? userId, CancellationToken ct)
    {
        const string sql = """
            SELECT c."communityid" AS "Id", c."artistid", c."name", c."description",
                   c."avatarurl" AS "Avatar", c."coverurl" AS "Cover",
                   COALESCE(c."rulesjson"::text,'[]') AS "rulesJson",
                   COUNT(DISTINCT cm."userid") AS "MemberCount",
                   CAST(CASE WHEN @UserId IS NOT NULL AND EXISTS
                       (SELECT 1 FROM public.communitymembers mine WHERE mine."communityid"=c."communityid" AND mine."userid"=@UserId)
                       THEN 1 ELSE 0 END AS boolean) AS "IsMember"
            FROM public.communities c
            INNER JOIN public.artists a ON a."artistid"=c."artistid" AND a."status"='Active'
            LEFT JOIN public.communitymembers cm ON cm."communityid"=c."communityid"
            GROUP BY c."communityid",c."artistid",c."name",c."description",c."avatarurl",c."coverurl",c."rulesjson"
            ORDER BY c."communityid";
            """;
        await using var db = new NpgsqlConnection(connectionString);
        var rows = await db.QueryAsync(sql, new { UserId = userId });
        return rows.Select(row => (object)new
        {
            row.Id, row.artistid, row.name, row.description, row.Avatar, row.Cover,
            Rules = ParseRules((string?)row.rulesJson), row.MemberCount, row.IsMember
        }).ToList();
    }

    public async Task<object?> GetCommunityAsync(int id, int? userId, CancellationToken ct)
    {
        const string sql = """
            SELECT c."communityid" AS "Id",c."artistid",c."name",c."description",c."avatarurl" AS "Avatar",c."coverurl" AS "Cover",
                   COALESCE(c."rulesjson"::text,'[]') AS "rulesJson",
                   (SELECT COUNT(1) FROM public.communitymembers cm WHERE cm."communityid"=c."communityid") AS "MemberCount",
                   CAST(CASE WHEN @UserId IS NOT NULL AND EXISTS
                       (SELECT 1 FROM public.communitymembers mine WHERE mine."communityid"=c."communityid" AND mine."userid"=@UserId)
                       THEN 1 ELSE 0 END AS boolean) AS "IsMember"
            FROM public.communities c INNER JOIN public.artists a ON a."artistid"=c."artistid" AND a."status"='Active'
            WHERE c."communityid"=@Id;
            """;
        await using var db = new NpgsqlConnection(connectionString);
        var row = await db.QuerySingleOrDefaultAsync(sql, new { Id = id, UserId = userId });
        return row is null ? null : new
        {
            row.Id, row.artistid, row.name, row.description, row.Avatar, row.Cover,
            Rules = ParseRules((string?)row.rulesJson), row.MemberCount, row.IsMember
        };
    }

    public async Task<List<object>> GetMembersAsync(int communityId, CancellationToken ct)
    {
        const string sql = """
            SELECT u."userid" AS Id,u."fullname",u."role",cm."joinedat"
            FROM public.communitymembers cm JOIN public.users u ON u."userid"=cm."userid"
            WHERE cm."communityid"=@CommunityId ORDER BY cm."joinedat" DESC;
            """;
        await using var db = new NpgsqlConnection(connectionString);
        return (await db.QueryAsync(sql, new { CommunityId = communityId })).Select(row => (object)row).ToList();
    }

    public async Task<List<CommunityPostView>> GetPostsAsync(int communityId, string? section, int? userId, CancellationToken ct, int limit = 50, int offset = 0, bool includeHidden = false, int? postId = null)
    {
        if (section is not null && section != "Fan" && section != "Artist")
            throw new ArgumentException("Section không hợp lệ", nameof(section));

        const string sql = """
            SELECT p."postid",p."communityid",p."authorid",u."fullname" AS AuthorName,p."section",p."content",p."ispinned",p."status",
                   p."createdat",p."updatedat",p."sharedpostid" AS "SharedPostId",
                   (SELECT COUNT(1) FROM public.postlikes l WHERE l."postid"=p."postid") AS LikeCount,
                   (SELECT COUNT(1) FROM public.comments c WHERE c."postid"=p."postid" AND c."status"='Visible') AS CommentCount,
                   CAST(CASE WHEN @UserId IS NOT NULL AND EXISTS
                       (SELECT 1 FROM public.postlikes mine WHERE mine."postid"=p."postid" AND mine."userid"=@UserId)
                       THEN 1 ELSE 0 END AS boolean) AS LikedByMe
            FROM public.posts p JOIN public.users u ON u."userid"=p."authorid"
            WHERE p."communityid"=@CommunityId AND (p."status"='Visible' OR (@IncludeHidden AND p."status"='Hidden'))
              AND (@Section IS NULL OR p."section"=@Section)
              AND (@PostId IS NULL OR p."postid"=@PostId)
            ORDER BY p."ispinned" DESC,p."createdat" DESC,p."postid" DESC
            LIMIT @Limit OFFSET @Offset;
            """;
        await using var db = new NpgsqlConnection(connectionString);
        var posts = (await db.QueryAsync<CommunityPostView>(sql, new { CommunityId = communityId, Section = section, UserId = userId, Limit = limit, Offset = offset, IncludeHidden = includeHidden, PostId = postId })).ToList();
        if (posts.Count == 0) return posts;
        var mediaRows = await db.QueryAsync<dynamic>(
            "SELECT \"postid\" AS \"PostId\",\"mediaid\" AS \"MediaId\",\"mediatype\" AS \"MediaType\",\"mediaurl\" AS \"MediaUrl\",\"sortorder\" AS \"SortOrder\" FROM public.postmedia WHERE \"postid\" = ANY(@PostIds) ORDER BY \"sortorder\",\"mediaid\"",
            new { PostIds = posts.Select(post => post.PostId).ToArray() });
        foreach (var row in mediaRows)
        {
            var post = posts.FirstOrDefault(item => item.PostId == (int)row.PostId);
            post?.Media.Add(new CommunityMediaView((int)row.MediaId, (string)row.MediaType, (string)row.MediaUrl, (int)row.SortOrder));
        }

        var sharedPostIds = posts
            .Where(post => post.SharedPostId.HasValue)
            .Select(post => post.SharedPostId!.Value)
            .Distinct()
            .ToArray();
        if (sharedPostIds.Length == 0) return posts;

        var sharedPosts = (await db.QueryAsync<CommunitySharedPostView>("""
            SELECT p."postid",p."authorid",u."fullname" AS "AuthorName",p."section",p."content",p."createdat"
            FROM public.posts p
            JOIN public.users u ON u."userid"=p."authorid"
            WHERE p."postid"=ANY(@PostIds) AND p."status"='Visible';
            """, new { PostIds = sharedPostIds })).ToDictionary(post => post.PostId);
        var sharedMediaRows = await db.QueryAsync<dynamic>(
            "SELECT \"postid\" AS \"PostId\",\"mediaid\" AS \"MediaId\",\"mediatype\" AS \"MediaType\",\"mediaurl\" AS \"MediaUrl\",\"sortorder\" AS \"SortOrder\" FROM public.postmedia WHERE \"postid\" = ANY(@PostIds) ORDER BY \"sortorder\",\"mediaid\"",
            new { PostIds = sharedPostIds });
        foreach (var row in sharedMediaRows)
        {
            if (sharedPosts.TryGetValue((int)row.PostId, out var sharedPost))
                sharedPost.Media.Add(new CommunityMediaView((int)row.MediaId, (string)row.MediaType, (string)row.MediaUrl, (int)row.SortOrder));
        }
        foreach (var post in posts)
        {
            if (post.SharedPostId is { } sharedPostId && sharedPosts.TryGetValue(sharedPostId, out var sharedPost))
                post.SharedPost = sharedPost;
        }
        return posts;
    }

    public async Task<List<CommunitySpotlightLeader>> GetSpotlightLeadersAsync(int communityId, int limit, CancellationToken ct)
    {
        const string sql = """
            WITH week_start AS (
                SELECT date_trunc('week', NOW() AT TIME ZONE 'UTC') AS started_at
            ),
            weekly_posts AS (
                SELECT p."authorid" AS "UserId", COUNT(*)::int AS "Posts"
                FROM public.posts p
                CROSS JOIN week_start w
                WHERE p."communityid"=@CommunityId AND p."section"='Fan' AND p."status"='Visible'
                  AND p."createdat">=w.started_at AND p."createdat"<w.started_at+INTERVAL '7 days'
                GROUP BY p."authorid"
            ),
            weekly_comments AS (
                SELECT c."userid" AS "UserId", COUNT(*)::int AS "Comments"
                FROM public.comments c
                JOIN public.posts p ON p."postid"=c."postid"
                CROSS JOIN week_start w
                WHERE p."communityid"=@CommunityId AND p."status"='Visible' AND c."status"='Visible'
                  AND c."createdat">=w.started_at AND c."createdat"<w.started_at+INTERVAL '7 days'
                GROUP BY c."userid"
            ),
            activity AS (
                SELECT COALESCE(p."UserId",c."UserId") AS "UserId",
                       COALESCE(p."Posts",0) AS "Posts", COALESCE(c."Comments",0) AS "Comments"
                FROM weekly_posts p
                FULL OUTER JOIN weekly_comments c ON c."UserId"=p."UserId"
            )
            SELECT a."UserId",u."fullname" AS "FullName",a."Posts",a."Comments",
                   (a."Posts"*10+a."Comments"*2)::int AS "Points"
            FROM activity a
            JOIN public.users u ON u."userid"=a."UserId"
            ORDER BY "Points" DESC,a."Posts" DESC,a."Comments" DESC,a."UserId"
            LIMIT @Limit;
            """;
        await using var db = new NpgsqlConnection(connectionString);
        var rows = await db.QueryAsync<CommunitySpotlightLeader>(sql, new { CommunityId = communityId, Limit = limit });
        return rows.ToList();
    }

    public async Task<bool> IsCommunityActiveAsync(int communityId, CancellationToken ct)
    {
        await using var db = new NpgsqlConnection(connectionString);
        return await db.ExecuteScalarAsync<int>("""
            SELECT COUNT(1) FROM public.communities c JOIN public.artists a ON a."artistid"=c."artistid"
            WHERE c."communityid"=@CommunityId AND a."status"='Active';
            """, new { CommunityId = communityId }) > 0;
    }

    public async Task<int?> GetMemberArtistOwnerAsync(int communityId, CancellationToken ct)
    {
        await using var db = new NpgsqlConnection(connectionString);
        return await db.QuerySingleOrDefaultAsync<int?>("""
            SELECT a."userid" FROM public.communities c JOIN public.artists a ON a."artistid"=c."artistid"
            WHERE c."communityid"=@CommunityId;
            """, new { CommunityId = communityId });
    }

    public async Task<bool> IsMemberAsync(int communityId, int userId, CancellationToken ct)
    {
        await using var db = new NpgsqlConnection(connectionString);
        return await db.ExecuteScalarAsync<int>("SELECT COUNT(1) FROM public.communitymembers WHERE \"communityid\"=@CommunityId AND \"userid\"=@UserId",
            new { CommunityId = communityId, UserId = userId }) > 0;
    }

    public async Task<List<int>> GetFollowingArtistIdsAsync(int userId, CancellationToken ct)
    {
        await using var db = new NpgsqlConnection(connectionString);
        return (await db.QueryAsync<int>("""
            SELECT c."artistid" FROM public.communitymembers cm
            JOIN public.communities c ON c."communityid"=cm."communityid" WHERE cm."userid"=@UserId;
            """, new { UserId = userId })).ToList();
    }

    public async Task<int> CreatePostAsync(int communityId, int authorId, string section, string? content,
        IReadOnlyCollection<CommunityMediaRequest> media, CancellationToken ct)
    {
        await using var db = new NpgsqlConnection(connectionString);
        await db.OpenAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);
        var postId = await db.ExecuteScalarAsync<int>("""
            INSERT INTO public.posts("communityid","authorid","section","content") VALUES(@CommunityId,@AuthorId,@Section,@Content)
            RETURNING "postid";
            """, new { CommunityId = communityId, AuthorId = authorId, Section = section, Content = content }, tx);
        await SaveMediaAsync(db, tx, postId, media);
        if (section == "Artist")
            await db.ExecuteAsync("""
                INSERT INTO public.notifications("userid","actorid","type","postid")
                SELECT cm."userid",@AuthorId,'ArtistPost',@PostId
                FROM public.communitymembers cm
                WHERE cm."communityid"=@CommunityId AND cm."userid"<>@AuthorId;
                """, new { CommunityId = communityId, AuthorId = authorId, PostId = postId }, tx);
        await tx.CommitAsync(ct);
        return postId;
    }

    public async Task<int?> CreateArtistRepostAsync(int sourcePostId, int artistUserId, string? caption, CancellationToken ct)
    {
        await using var db = new NpgsqlConnection(connectionString);
        await db.OpenAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);

        var source = await db.QuerySingleOrDefaultAsync<ArtistRepostSource>("""
            SELECT p."communityid" AS "CommunityId",p."section" AS "Section",p."status" AS "Status",
                   a."userid" AS "ArtistUserId"
            FROM public.posts p
            JOIN public.communities c ON c."communityid"=p."communityid"
            JOIN public.artists a ON a."artistid"=c."artistid"
            WHERE p."postid"=@PostId;
            """, new { PostId = sourcePostId }, tx);
        if (source is null || source.Section != "Fan" || source.Status != "Visible" || source.ArtistUserId != artistUserId)
            return null;

        var repostId = await db.ExecuteScalarAsync<int>("""
            INSERT INTO public.posts("communityid","authorid","section","content","sharedpostid")
            VALUES(@CommunityId,@ArtistUserId,'Artist',@Caption,@SourcePostId)
            RETURNING "postid";
            """, new
        {
            source.CommunityId,
            ArtistUserId = artistUserId,
            Caption = caption,
            SourcePostId = sourcePostId
        }, tx);
        await db.ExecuteAsync("""
            INSERT INTO public.notifications("userid","actorid","type","postid")
            SELECT cm."userid",@ArtistUserId,'ArtistPost',@RepostId
            FROM public.communitymembers cm
            WHERE cm."communityid"=@CommunityId AND cm."userid"<>@ArtistUserId;
            """, new { source.CommunityId, ArtistUserId = artistUserId, RepostId = repostId }, tx);
        await tx.CommitAsync(ct);
        return repostId;
    }

    public async Task<(int? CommunityId, int? AuthorId, string? Section, string? Status)> GetPostPermissionAsync(int postId, CancellationToken ct)
    {
        await using var db = new NpgsqlConnection(connectionString);
        return await db.QuerySingleOrDefaultAsync<(int?, int?, string?, string?)>(
            "SELECT \"communityid\",\"authorid\",\"section\",\"status\" FROM public.posts WHERE \"postid\"=@PostId", new { PostId = postId });
    }

    public async Task<bool> UpdatePostAsync(int postId, string? content, IReadOnlyCollection<CommunityMediaRequest>? media, CancellationToken ct)
    {
        await using var db = new NpgsqlConnection(connectionString);
        await db.OpenAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);
        var changed = await db.ExecuteAsync("UPDATE public.posts SET \"content\"=@Content,\"updatedat\"=NOW() AT TIME ZONE 'UTC' WHERE \"postid\"=@PostId AND \"status\" IN ('Visible','Hidden')",
            new { PostId = postId, Content = content }, tx);
        if (changed == 0) return false;
        if (media is not null)
        {
            await db.ExecuteAsync("DELETE FROM public.postmedia WHERE \"postid\"=@PostId", new { PostId = postId }, tx);
            await SaveMediaAsync(db, tx, postId, media);
        }
        await tx.CommitAsync(ct);
        return true;
    }

    public async Task<bool> DeletePostAsync(int postId, CancellationToken ct)
    {
        await using var db = new NpgsqlConnection(connectionString);
        await db.OpenAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);
        var changed = await db.ExecuteAsync("UPDATE public.posts SET \"status\"='Deleted',\"updatedat\"=NOW() AT TIME ZONE 'UTC' WHERE \"postid\"=@PostId AND \"status\" IN ('Visible','Hidden')",
            new { PostId = postId }, tx);
        if (changed == 1) await tx.CommitAsync(ct);
        return changed == 1;
    }

    public async Task<bool> SetPostStatusAsync(int postId, string status, CancellationToken ct)
    {
        await using var db = new NpgsqlConnection(connectionString);
        await db.OpenAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);
        var changed = await db.ExecuteAsync("UPDATE public.posts SET \"status\"=@Status,\"updatedat\"=NOW() AT TIME ZONE 'UTC' WHERE \"postid\"=@PostId AND \"status\" IN ('Visible','Hidden')",
            new { PostId = postId, Status = status }, tx);
        if (changed == 1) await tx.CommitAsync(ct);
        return changed == 1;
    }

    public async Task<bool> UpdateCommunityAsync(int id, string description, string? cover, IReadOnlyCollection<string> rules, CancellationToken ct)
    {
        await using var db = new NpgsqlConnection(connectionString);
        await db.OpenAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);
        var changed = await db.ExecuteAsync("UPDATE public.communities SET \"description\"=@Description,\"coverurl\"=@Cover,\"rulesjson\"=@RulesJson::jsonb WHERE \"communityid\"=@Id",
            new { Id = id, Description = description, Cover = cover, RulesJson = JsonSerializer.Serialize(rules) }, tx);
        if (changed == 1) await tx.CommitAsync(ct);
        return changed == 1;
    }

    public async Task<bool> CreateShareAsync(int postId, int userId, CancellationToken ct)
    {
        await using var db = new NpgsqlConnection(connectionString);
        await db.OpenAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);
        var authorId = await db.QuerySingleOrDefaultAsync<int?>("SELECT \"authorid\" FROM public.posts WHERE \"postid\"=@PostId AND \"status\"='Visible'", new { PostId = postId }, tx);
        if (authorId is null) return false;
        await db.ExecuteAsync("INSERT INTO public.postshares(\"postid\",\"userid\") VALUES(@PostId,@UserId)", new { PostId = postId, UserId = userId }, tx);
        if (authorId.Value != userId)
            await db.ExecuteAsync("INSERT INTO public.notifications(\"userid\",\"actorid\",\"type\",\"postid\") VALUES(@UserId,@ActorId,'PostShare',@PostId)", new { UserId = authorId.Value, ActorId = userId, PostId = postId }, tx);
        await tx.CommitAsync(ct);
        return true;
    }

    public async Task<List<object>> GetNotificationsAsync(int userId, int limit, int offset, CancellationToken ct)
    {
        const string sql = """
            SELECT n."notificationid" AS "notificationId",n."type",n."postid" AS "postId",
                   n."commentid" AS "commentId",n."orderid" AS "orderId",
                   n."communityid" AS "communityId",n."isread" AS "isRead",
                   n."createdat" AS "createdAt",n."actorid" AS "actorId",u."fullname" AS "actorName",
                   CASE WHEN n."type"='ArtistPost' THEN 'Bài viết mới từ nghệ sĩ'
                        WHEN n."type"='PostLike' THEN 'Bài viết được thích'
                        WHEN n."type"='PostComment' THEN 'Bài viết có bình luận mới'
                        WHEN n."type"='CommentReply' THEN 'Bình luận có phản hồi mới'
                        WHEN n."type"='PostShare' THEN 'Bài viết được chia sẻ'
                        WHEN n."type"='CommunityJoined' THEN 'Thành viên mới gia nhập cộng đồng'
                        ELSE 'Thông báo đơn hàng' END AS title,
                   CASE WHEN n."type"='ArtistPost' THEN COALESCE(a."name",u."fullname") || ' vừa đăng bài viết mới'
                        WHEN n."type"='PostLike' THEN COALESCE(u."fullname",'Ai đó') || ' đã thích bài viết của bạn'
                        WHEN n."type"='PostComment' THEN COALESCE(u."fullname",'Ai đó') || ' đã bình luận bài viết của bạn'
                        WHEN n."type"='CommentReply' THEN COALESCE(u."fullname",'Ai đó') || ' đã trả lời bình luận của bạn'
                        WHEN n."type"='PostShare' THEN COALESCE(u."fullname",'Ai đó') || ' đã chia sẻ bài viết của bạn'
                        WHEN n."type"='CommunityJoined' THEN COALESCE(u."fullname",'Ai đó') || ' đã tham gia ' || COALESCE(joined_community."name",'cộng đồng')
                        ELSE 'Đơn hàng của bạn đã được giao' END AS message,
                   CASE WHEN n."postid" IS NOT NULL THEN
                        '/artist-panel/community.html?section=' || COALESCE(p."section",'Fan') || '&post=' || n."postid" ||
                        CASE WHEN n."commentid" IS NOT NULL THEN '#comment-' || n."commentid" ELSE '' END
                        WHEN n."communityid" IS NOT NULL THEN '/artist-panel/community.html'
                        WHEN n."orderid" IS NOT NULL THEN '/account.html#orders' ELSE NULL END AS "targetUrl"
            FROM public.notifications n
            LEFT JOIN public.users u ON u."userid"=n."actorid"
            LEFT JOIN public.posts p ON p."postid"=n."postid"
            LEFT JOIN public.communities c ON c."communityid"=p."communityid"
            LEFT JOIN public.artists a ON a."artistid"=c."artistid"
            LEFT JOIN public.communities joined_community ON joined_community."communityid"=n."communityid"
            WHERE n."userid"=@UserId ORDER BY n."createdat" DESC,n."notificationid" DESC
            LIMIT @Limit OFFSET @Offset;
            """;
        await using var db = new NpgsqlConnection(connectionString);
        var rows = await db.QueryAsync(sql, new { UserId = userId, Limit = limit, Offset = offset });
        return rows.Select(row => (object)row).ToList();
    }

    public async Task<bool> MarkNotificationReadAsync(int userId, int notificationId, CancellationToken ct)
    {
        await using var db = new NpgsqlConnection(connectionString);
        await db.OpenAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);
        var changed = await db.ExecuteAsync("UPDATE public.notifications SET \"isread\"=true WHERE \"notificationid\"=@NotificationId AND \"userid\"=@UserId",
            new { NotificationId = notificationId, UserId = userId }, tx);
        if (changed == 1) await tx.CommitAsync(ct);
        return changed == 1;
    }

    public async Task<int> MarkAllNotificationsReadAsync(int userId, CancellationToken ct)
    {
        await using var db = new NpgsqlConnection(connectionString);
        await db.OpenAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);
        var changed = await db.ExecuteAsync("UPDATE public.notifications SET \"isread\"=true WHERE \"userid\"=@UserId AND \"isread\"=false", new { UserId = userId }, tx);
        await tx.CommitAsync(ct);
        return changed;
    }

    public async Task<int> MarkAllNotificationsUnreadAsync(int userId, CancellationToken ct)
    {
        await using var db = new NpgsqlConnection(connectionString);
        await db.OpenAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);
        var changed = await db.ExecuteAsync("UPDATE public.notifications SET \"isread\"=false WHERE \"userid\"=@UserId AND \"isread\"=true", new { UserId = userId }, tx);
        await tx.CommitAsync(ct);
        return changed;
    }

    public async Task<bool> SetLikeAsync(int postId, int userId, bool liked, CancellationToken ct)
    {
        await using var db = new NpgsqlConnection(connectionString);
        await db.OpenAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);
        if (liked)
            await db.ExecuteAsync("""
                WITH inserted AS (
                    INSERT INTO public.postlikes ("postid", "userid")
                    SELECT @PostId, @UserId
                    WHERE EXISTS (SELECT 1 FROM public.posts WHERE "postid"=@PostId AND "status"='Visible')
                    ON CONFLICT ("postid", "userid") DO NOTHING
                    RETURNING "postid"
                )
                INSERT INTO public.notifications("userid","actorid","type","postid")
                SELECT p."authorid",@UserId,'PostLike',p."postid"
                FROM inserted i JOIN public.posts p ON p."postid"=i."postid"
                WHERE p."authorid"<>@UserId;
                """, new { PostId = postId, UserId = userId }, tx);
        else
            await db.ExecuteAsync("DELETE FROM public.postlikes WHERE \"postid\"=@PostId AND \"userid\"=@UserId AND EXISTS(SELECT 1 FROM public.posts WHERE \"postid\"=@PostId AND \"status\"='Visible')",
                new { PostId = postId, UserId = userId }, tx);
        var postIsVisible = await db.ExecuteScalarAsync<int>("SELECT COUNT(1) FROM public.posts WHERE \"postid\"=@PostId AND \"status\"='Visible'", new { PostId = postId }, tx) > 0;
        if (postIsVisible) await tx.CommitAsync(ct);
        return postIsVisible;
    }

    public async Task<List<CommunityCommentView>> GetCommentsAsync(int postId, CancellationToken ct, int limit = 50, int offset = 0)
    {
        await using var db = new NpgsqlConnection(connectionString);
        return (await db.QueryAsync<CommunityCommentView>("""
            SELECT c."commentid",c."postid",c."userid",u."fullname" AS AuthorName,c."parentcommentid",c."content",c."createdat",c."updatedat"
            FROM public.comments c JOIN public.users u ON u."userid"=c."userid"
            WHERE c."postid"=@PostId AND c."status"='Visible' ORDER BY c."createdat",c."commentid"
            LIMIT @Limit OFFSET @Offset;
            """, new { PostId = postId, Limit = limit, Offset = offset })).ToList();
    }

    public async Task<int?> CreateCommentAsync(int postId, int userId, int? parentId, string content, CancellationToken ct)
    {
        await using var db = new NpgsqlConnection(connectionString);
        await db.OpenAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);
        if (await db.ExecuteScalarAsync<int>("SELECT COUNT(1) FROM public.posts WHERE \"postid\"=@PostId AND \"status\"='Visible'", new { PostId = postId }, tx) == 0)
            return null;
        if (parentId is not null && await db.ExecuteScalarAsync<int>("SELECT COUNT(1) FROM public.comments WHERE \"commentid\"=@ParentId AND \"postid\"=@PostId AND \"status\"='Visible'",
            new { ParentId = parentId, PostId = postId }, tx) == 0) return -1;
        var id = await db.ExecuteScalarAsync<int>("INSERT INTO public.comments(\"postid\",\"userid\",\"parentcommentid\",\"content\") VALUES(@PostId,@UserId,@ParentId,@Content) RETURNING \"commentid\";",
            new { PostId = postId, UserId = userId, ParentId = parentId, Content = content }, tx);
        var recipientId = parentId is null
            ? await db.QuerySingleOrDefaultAsync<int?>("SELECT \"authorid\" FROM public.posts WHERE \"postid\"=@PostId", new { PostId = postId }, tx)
            : await db.QuerySingleOrDefaultAsync<int?>("SELECT \"userid\" FROM public.comments WHERE \"commentid\"=@ParentId", new { ParentId = parentId }, tx);
        if (recipientId is not null && recipientId.Value != userId)
            await db.ExecuteAsync("INSERT INTO public.notifications(\"userid\",\"actorid\",\"type\",\"postid\",\"commentid\") VALUES(@RecipientId,@UserId,@Type,@PostId,@CommentId)",
                new { RecipientId = recipientId.Value, UserId = userId, Type = parentId is null ? "PostComment" : "CommentReply", PostId = postId, CommentId = id }, tx);
        await tx.CommitAsync(ct);
        return id;
    }

    public async Task<(int? UserId, int? PostId, int? CommunityId, string? Status)> GetCommentPermissionAsync(int commentId, CancellationToken ct)
    {
        await using var db = new NpgsqlConnection(connectionString);
        return await db.QuerySingleOrDefaultAsync<(int?, int?, int?, string?)>("""
            SELECT c."userid",c."postid",p."communityid",c."status" FROM public.comments c JOIN public.posts p ON p."postid"=c."postid" WHERE c."commentid"=@CommentId
            """, new { CommentId = commentId });
    }

    public async Task<bool> UpdateCommentAsync(int commentId, string content, CancellationToken ct)
    {
        await using var db = new NpgsqlConnection(connectionString);
        await db.OpenAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);
        var changed = await db.ExecuteAsync("UPDATE public.comments SET \"content\"=@Content,\"updatedat\"=NOW() AT TIME ZONE 'UTC' WHERE \"commentid\"=@CommentId AND \"status\"='Visible'",
            new { CommentId = commentId, Content = content }, tx);
        if (changed == 1) await tx.CommitAsync(ct);
        return changed == 1;
    }

    public async Task<bool> DeleteCommentAsync(int commentId, CancellationToken ct)
    {
        await using var db = new NpgsqlConnection(connectionString);
        await db.OpenAsync(ct);
        await using var tx = await db.BeginTransactionAsync(ct);
        var changed = await db.ExecuteAsync("UPDATE public.comments SET \"status\"='Deleted',\"updatedat\"=NOW() AT TIME ZONE 'UTC' WHERE \"commentid\"=@CommentId AND \"status\"='Visible'",
            new { CommentId = commentId }, tx);
        if (changed == 1) await tx.CommitAsync(ct);
        return changed == 1;
    }

    public async Task<List<object>> GetAdminCommunitiesAsync(CancellationToken ct)
    {
        await using var db = new NpgsqlConnection(connectionString);
        var rows = await db.QueryAsync("""
            SELECT c."communityid" AS "Id",c."artistid",c."name",c."description",c."avatarurl" AS "Avatar",c."coverurl" AS "Cover",
                   a."name" AS "ArtistName",a."slug" AS "ArtistSlug",
                   (SELECT COUNT(1) FROM public.communitymembers cm WHERE cm."communityid"=c."communityid") AS "MemberCount",
                   (SELECT COUNT(1) FROM public.posts p WHERE p."communityid"=c."communityid" AND p."status"='Visible') AS "PostCount"
            FROM public.communities c JOIN public.artists a ON a."artistid"=c."artistid" ORDER BY c."communityid";
            """);
        return rows.Select(row => (object)row).ToList();
    }

    private static async Task SaveMediaAsync(NpgsqlConnection db, System.Data.Common.DbTransaction tx, int postId,
        IEnumerable<CommunityMediaRequest> media)
    {
        var order = 0;
        foreach (var item in media)
            await db.ExecuteAsync("INSERT INTO public.postmedia(\"postid\",\"mediatype\",\"mediaurl\",\"sortorder\") VALUES(@PostId,@MediaType,@MediaUrl,@SortOrder)",
                new { PostId = postId,
                    MediaType = item.MediaType?.Equals("Video", StringComparison.OrdinalIgnoreCase) == true ? "Video" : "Image",
                    MediaUrl = item.MediaUrl?.Trim(), SortOrder = order++ }, tx);
    }

    private sealed record ArtistRepostSource(int CommunityId, string Section, string Status, int ArtistUserId);

    private static List<string> ParseRules(string? json) =>
        string.IsNullOrWhiteSpace(json) ? new List<string>() : JsonSerializer.Deserialize<List<string>>(json) ?? new List<string>();
}
