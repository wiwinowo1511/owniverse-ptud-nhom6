(function () {
  "use strict";

  let communityId = null;
  let community = null;
  let currentArtist = null;
  let currentUserId = null;
  let activeSection = "Artist";
  let activePosts = [];
  let searchQuery = "";
  let editingPost = null;
  let sharingPost = null;
  let previewRules = [];
  let requestedPostId = null;
  let requestedCommentId = null;
  let requestedSection = "Artist";

  function valueOf(object, key) {
    if (!object || typeof object !== "object") return undefined;
    const actualKey = Object.keys(object).find(function (item) {
      return item.toLowerCase() === key.toLowerCase();
    });
    return actualKey ? object[actualKey] : undefined;
  }

  function initials(name) {
    return String(name || "").trim().split(/\s+/).filter(Boolean).slice(-2)
      .map(function (part) { return part.charAt(0); }).join("").toLocaleUpperCase("vi") || "OV";
  }

  function formatCount(value) {
    const count = Number(value);
    return Number.isFinite(count) ? new Intl.NumberFormat("vi-VN").format(count) : "0";
  }

  function formatDate(value) {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? "Gần đây"
      : new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
  }

  function mediaUrl(value) {
    const path = String(value || "").trim();
    if (!path) return "";
    try {
      const url = new URL(path, window.location.origin + "/");
      if (url.protocol === "https:" || url.origin === window.location.origin) return url.href;
      if (url.protocol === "http:" && ["localhost", "127.0.0.1", "::1"].includes(url.hostname)) return url.href;
    } catch (error) {
      return "";
    }
    return "";
  }

  function setStatus(selector, message, isError) {
    const element = document.querySelector(selector);
    if (!element) return;
    element.textContent = message;
    element.classList.toggle("is-error", Boolean(isError));
    element.classList.remove("is-success");
  }

  function setImageOrPlaceholder(image, placeholder, source, alt) {
    const safeSource = mediaUrl(source);
    if (!safeSource) {
      image.hidden = true;
      placeholder.hidden = false;
      return;
    }
    image.src = safeSource;
    image.alt = alt || "";
    image.hidden = false;
    placeholder.hidden = true;
    image.onerror = function () {
      image.hidden = true;
      placeholder.hidden = false;
    };
  }

  function renderRules(rules) {
    const list = document.querySelector("[data-community-rules]");
    const empty = document.querySelector("[data-no-rules]");
    list.replaceChildren();
    previewRules = Array.isArray(rules)
      ? rules.map(function (rule) { return String(rule || "").trim(); }).filter(Boolean)
      : String(rules || "").split(/\r?\n/).map(function (rule) { return rule.trim(); }).filter(Boolean);
    previewRules.forEach(function (rule) {
      const item = document.createElement("li");
      item.textContent = rule;
      list.appendChild(item);
    });
    empty.hidden = previewRules.length > 0;
  }

  function renderCommunity(data) {
    community = data;
    const name = String(valueOf(data, "name") || "Cộng đồng nghệ sĩ");
    const description = String(valueOf(data, "description") || "").trim();
    const artistName = String(valueOf(currentArtist, "name") || name);
    const cover = valueOf(data, "cover") || valueOf(data, "coverUrl")
      || valueOf(currentArtist, "cover");
    const avatar = valueOf(currentArtist, "avatar") || valueOf(data, "avatar");
    document.querySelector("[data-community-name]").textContent = name;
    document.querySelector("[data-community-member-count]").textContent =
      formatCount(valueOf(data, "memberCount")) + " thành viên";
    document.querySelector("[data-community-description]").textContent =
      description || "Chưa có nội dung giới thiệu.";
    setImageOrPlaceholder(
      document.querySelector("[data-community-cover]"),
      document.querySelector("[data-community-cover-placeholder]"),
      cover,
      "Ảnh bìa cộng đồng"
    );
    const avatarPlaceholder = document.querySelector("[data-community-avatar-placeholder]");
    avatarPlaceholder.textContent = initials(artistName);
    setImageOrPlaceholder(
      document.querySelector("[data-community-avatar]"),
      avatarPlaceholder,
      avatar,
      "Ảnh đại diện " + artistName
    );
    renderRules(valueOf(data, "rules"));
  }

  function signalCommunityLoaded(id) {
    const page = document.querySelector(".artist-community-content");
    if (!page) return;
    page.dataset.communityLoaded = "true";
    if (Number.isSafeInteger(Number(id)) && Number(id) > 0) {
      page.dataset.communityId = String(id);
    }
    page.dispatchEvent(new CustomEvent("community:loaded", {
      detail: { communityId: id || null }
    }));
  }

  function renderMembers(members) {
    const list = document.querySelector("[data-community-members]");
    const status = document.querySelector("[data-members-status]");
    list.replaceChildren();
    if (!Array.isArray(members)) throw new Error("Dữ liệu thành viên cộng đồng không hợp lệ.");
    status.textContent = "";
    status.classList.remove("is-error", "is-empty");

    if (members.length === 0) {
      status.textContent = "Chưa có thành viên tham gia. Khách hàng có thể tham gia từ trang cộng đồng.";
      status.classList.add("is-empty");
      return;
    }

    status.textContent = "";
    status.classList.remove("is-empty", "is-error");
    members.slice(0, 6).forEach(function (member) {
      const name = String(valueOf(member, "fullName") || valueOf(member, "name") || "Thành viên");
      const item = document.createElement("span");
      item.className = "artist-community-member";
      item.title = name;
      item.setAttribute("aria-label", name);
      const avatar = document.createElement("span");
      avatar.className = "artist-community-member-avatar";
      avatar.textContent = initials(name);
      const label = document.createElement("span");
      label.className = "artist-community-member-name";
      label.textContent = name;
      item.append(avatar, label);
      list.appendChild(item);
    });
    if (members.length > 6) {
      const overflow = document.createElement("span");
      overflow.className = "artist-community-member-overflow";
      overflow.textContent = "+" + (members.length - 6);
      overflow.setAttribute("aria-label", (members.length - 6) + " thành viên khác");
      list.appendChild(overflow);
    }
  }

  function makeMediaRequest(post) {
    const media = valueOf(post, "media");
    if (!Array.isArray(media)) return [];
    return media.map(function (item) {
      return {
        mediaType: valueOf(item, "mediaType"),
        mediaUrl: valueOf(item, "mediaUrl")
      };
    });
  }

  function renderPostMedia(post) {
    const mediaContainer = document.createElement("div");
    mediaContainer.className = "artist-community-post-media";
    const media = valueOf(post, "media");
    if (!Array.isArray(media) || media.length === 0) return mediaContainer;

    media.forEach(function (item) {
      const source = mediaUrl(valueOf(item, "mediaUrl"));
      if (!source) return;
      const isVideo = String(valueOf(item, "mediaType") || "").toLowerCase() === "video";
      const element = document.createElement(isVideo ? "video" : "img");
      element.src = source;
      element.alt = isVideo ? "Video bài viết" : "Ảnh bài viết";
      element.loading = "lazy";
      if (isVideo) {
        element.controls = true;
        element.preload = "metadata";
      }
      mediaContainer.appendChild(element);
    });
    return mediaContainer;
  }

  function renderPost(post) {
    const postId = valueOf(post, "postId");
    const authorName = String(valueOf(post, "authorName") || "Thành viên");
    const authorId = Number(valueOf(post, "authorId"));
    const section = String(valueOf(post, "section") || activeSection);
    const isArtistPost = section.toLowerCase() === "artist";
    const isOwnerPost = isArtistPost && authorId === currentUserId;
    const isDemo = Boolean(valueOf(post, "isDemo"));
    const status = String(valueOf(post, "status") || "Visible").toLowerCase();

    const card = document.createElement("article");
    card.className = "artist-community-post";
    card.dataset.postId = String(postId);
    if (status === "hidden") card.classList.add("is-hidden");

    const header = document.createElement("header");
    header.className = "artist-community-post-header";
    const avatarSource = isArtistPost ? mediaUrl(valueOf(currentArtist, "avatar")) : "";
    let avatar;
    if (avatarSource) {
      avatar = document.createElement("img");
      avatar.className = "artist-community-post-avatar artist-community-post-avatar-image";
      avatar.src = avatarSource;
      avatar.alt = "Ảnh đại diện " + authorName;
      avatar.onerror = function () {
        const fallback = document.createElement("span");
        fallback.className = "artist-community-post-avatar";
        fallback.textContent = initials(authorName);
        fallback.setAttribute("aria-hidden", "true");
        avatar.replaceWith(fallback);
      };
    } else {
      avatar = document.createElement("span");
      avatar.className = "artist-community-post-avatar";
      avatar.textContent = initials(authorName);
      avatar.setAttribute("aria-hidden", "true");
    }
    const author = document.createElement("div");
    author.className = "artist-community-post-author";
    const name = document.createElement("strong");
    name.textContent = authorName;
    const date = document.createElement("time");
    date.dateTime = String(valueOf(post, "createdAt") || "");
    date.textContent = formatDate(valueOf(post, "createdAt"));
    author.append(name, date);
    header.append(avatar, author);

    const badge = document.createElement("span");
    badge.className = "artist-community-post-badge";
    badge.textContent = isArtistPost ? "Nghệ sĩ" : "Cộng đồng";
    header.appendChild(badge);
    if (isDemo) {
      const demoBadge = document.createElement("span");
      demoBadge.className = "artist-community-demo-badge";
      demoBadge.textContent = "Bài mẫu";
      header.appendChild(demoBadge);
    }

    if (isOwnerPost) {
      const menu = document.createElement("details");
      menu.className = "artist-community-post-menu";
      const summary = document.createElement("summary");
      summary.textContent = "•••";
      summary.setAttribute("aria-label", "Thao tác bài viết");
      const actions = document.createElement("div");
      actions.className = "artist-community-post-menu-items";
      [
        ["Chỉnh sửa", "data-post-edit"],
        ["Xóa bài viết", "data-post-delete"],
        [status === "hidden" ? "Bỏ ẩn bài viết" : "Ẩn bài viết", "data-post-hide"]
      ].forEach(function (action) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = action[0];
        button.setAttribute(action[1], "");
        button.dataset.postId = String(postId);
        actions.appendChild(button);
      });
      menu.append(summary, actions);
      header.appendChild(menu);
    }

    card.appendChild(header);
    const contentText = String(valueOf(post, "content") || "").trim();
    if (contentText) {
      const content = document.createElement("p");
      content.className = "artist-community-post-content";
      content.textContent = contentText;
      card.appendChild(content);
    }

    const sharedPost = valueOf(post, "sharedPost");
    if (sharedPost) {
      const sharedCard = document.createElement("blockquote");
      sharedCard.className = "artist-community-shared-post";
      const sharedAuthor = document.createElement("strong");
      sharedAuthor.textContent = String(valueOf(sharedPost, "authorName") || "Thành viên");
      const sharedDate = document.createElement("time");
      sharedDate.dateTime = String(valueOf(sharedPost, "createdAt") || "");
      sharedDate.textContent = formatDate(valueOf(sharedPost, "createdAt"));
      const sharedHeader = document.createElement("div");
      sharedHeader.className = "artist-community-shared-post-header";
      sharedHeader.append(sharedAuthor, sharedDate);
      sharedCard.appendChild(sharedHeader);
      const sharedContentText = String(valueOf(sharedPost, "content") || "").trim();
      if (sharedContentText) {
        const sharedContent = document.createElement("p");
        sharedContent.textContent = sharedContentText;
        sharedCard.appendChild(sharedContent);
      }
      const sharedMedia = renderPostMedia(sharedPost);
      if (sharedMedia.childElementCount > 0) {
        sharedMedia.classList.add("artist-community-shared-post-media");
        sharedCard.appendChild(sharedMedia);
      }
      card.appendChild(sharedCard);
    }

    const media = renderPostMedia(post);
    if (media.childElementCount > 0) card.appendChild(media);

    const footer = document.createElement("footer");
    footer.className = "artist-community-post-footer";
    const actions = document.createElement("div");
    actions.className = "artist-community-post-actions";
    const likeButton = document.createElement("button");
    likeButton.type = "button";
    likeButton.disabled = isDemo;
    likeButton.dataset.postLike = String(postId);
    likeButton.setAttribute("aria-pressed", String(Boolean(valueOf(post, "likedByMe"))));
    likeButton.classList.toggle("is-liked", Boolean(valueOf(post, "likedByMe")));
    const likeCount = formatCount(valueOf(post, "likeCount"));
    likeButton.setAttribute("aria-label", (Boolean(valueOf(post, "likedByMe")) ? "Bỏ thích" : "Thích") + ", " + likeCount + " lượt");
    likeButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/></svg><span data-like-count>' + likeCount + "</span>";
    const commentButton = document.createElement("button");
    commentButton.type = "button";
    commentButton.disabled = isDemo;
    commentButton.dataset.commentsToggle = String(postId);
    const commentCount = formatCount(valueOf(post, "commentCount"));
    commentButton.setAttribute("aria-label", "Bình luận, " + commentCount + " bình luận");
    commentButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5H4l1.8-4.5A8.5 8.5 0 1 1 21 11.5Z"/></svg><span data-comment-count>' + commentCount + "</span>";
    const isFanPost = section.toLowerCase() === "fan";
    actions.append(likeButton, commentButton);
    if (isFanPost) {
      const shareButton = document.createElement("button");
      shareButton.type = "button";
      shareButton.disabled = isDemo;
      shareButton.dataset.postShare = String(postId);
      shareButton.setAttribute("aria-label", "Chia sẻ lên trang nghệ sĩ");
      shareButton.title = "Chia sẻ lên trang nghệ sĩ";
      shareButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.7 10.5 6.6-4M8.7 13.5l6.6 4"/></svg>';
      actions.appendChild(shareButton);
    }
    footer.appendChild(actions);
    card.appendChild(footer);

    const comments = document.createElement("section");
    comments.className = "artist-community-comments";
    comments.dataset.commentsPanel = String(postId);
    comments.hidden = true;
    const commentList = document.createElement("div");
    commentList.className = "artist-community-comment-list";
    commentList.dataset.commentList = "";
    const commentStatus = document.createElement("p");
    commentStatus.className = "artist-community-feed-status";
    commentStatus.dataset.commentStatus = "";
    const form = document.createElement("form");
    form.className = "artist-community-comment-form";
    form.dataset.commentForm = String(postId);
    const input = document.createElement("input");
    input.type = "text";
    input.maxLength = 2000;
    input.required = true;
    input.placeholder = "Viết bình luận...";
    input.setAttribute("aria-label", "Nội dung bình luận");
    const submit = document.createElement("button");
    submit.type = "submit";
    submit.textContent = "Gửi";
    form.append(input, submit);
    comments.append(commentList, commentStatus, form);
    card.appendChild(comments);
    return card;
  }

  function applySearch() {
    const cards = document.querySelectorAll(".artist-community-post");
    let visibleCount = 0;
    cards.forEach(function (card) {
      const matches = !searchQuery || card.textContent.toLocaleLowerCase("vi").includes(searchQuery);
      card.hidden = !matches;
      if (matches) visibleCount += 1;
    });
    const empty = document.querySelector(activeSection === "Fan" ? "[data-community-empty]" : "[data-artist-empty]");
    if (empty) {
      empty.hidden = activePosts.length > 0 && visibleCount > 0;
      empty.textContent = activePosts.length > 0
        ? "Không tìm thấy bài viết phù hợp."
        : activeSection === "Fan"
          ? "Chưa có bài viết nào trong cộng đồng."
          : "Nghệ sĩ chưa đăng bài viết nào.";
    }
  }

  function renderPosts(posts) {
    const list = document.querySelector(activeSection === "Fan" ? "[data-community-posts]" : "[data-artist-posts]");
    const empty = document.querySelector(activeSection === "Fan" ? "[data-community-empty]" : "[data-artist-empty]");
    if (!Array.isArray(posts)) throw new Error("Dữ liệu bài viết không hợp lệ.");
    list.replaceChildren();
    activePosts = posts;
    posts.forEach(function (post) { list.appendChild(renderPost(post)); });
    empty.hidden = posts.length > 0;
    empty.textContent = activeSection === "Fan"
      ? "Chưa có bài viết nào trong cộng đồng."
      : "Nghệ sĩ chưa đăng bài viết nào.";
    applySearch();
  }

  async function loadPosts(section) {
    activeSection = section;
    if (!communityId) return;
    setStatus("[data-feed-status]", "Đang tải bài viết...", false);
    try {
      const posts = await apiRequest(
        "/api/communities/" + encodeURIComponent(communityId) + "/posts?section=" + encodeURIComponent(section) + "&includeHidden=" + (section === "Artist") + "&limit=20&offset=0",
        { auth: true }
      );
      if (!Array.isArray(posts)) throw new Error("Dữ liệu bài viết không hợp lệ.");
      if (requestedPostId && requestedSection === section &&
          !posts.some(function (post) { return Number(valueOf(post, "postId")) === requestedPostId; })) {
        try {
          const targetPost = await apiRequest("/api/posts/" + encodeURIComponent(requestedPostId), { auth: true });
          if (String(valueOf(targetPost, "section") || "").toLowerCase() === section.toLowerCase()) {
            posts.unshift(targetPost);
          }
        } catch (error) {
          if (error.status !== 404) throw error;
        }
      }
      renderPosts(posts);
      setStatus("[data-feed-status]", "", false);
      await focusRequestedPost(section);
    } catch (error) {
      renderPosts([]);
      setStatus("[data-feed-status]", error.message || "Không thể tải bài viết.", true);
    }
  }

  async function loadCommunity() {
    setStatus("[data-community-status]", "Đang tải thông tin cộng đồng...", false);
    if (typeof apiRequest !== "function") throw new Error("Không khởi tạo được kết nối API.");
    currentArtist = await apiRequest("/api/artists/me", { auth: true });
    const currentUser = typeof getCurrentUser === "function" ? getCurrentUser() : null;
    currentUserId = Number(valueOf(currentUser, "id"));
    const artistId = Number(valueOf(currentArtist, "id"));
    const communities = await apiRequest("/api/communities", { auth: true });
    if (!Array.isArray(communities)) throw new Error("Dữ liệu cộng đồng không hợp lệ.");
    const linkedCommunity = communities.find(function (item) {
      return Number(valueOf(item, "artistId")) === artistId;
    });
    if (!linkedCommunity) throw new Error("Chưa tìm thấy cộng đồng được liên kết với tài khoản nghệ sĩ.");

    communityId = valueOf(linkedCommunity, "id");
    const detail = await apiRequest("/api/communities/" + encodeURIComponent(communityId), { auth: true });
    if (!detail || Number(valueOf(detail, "artistId")) !== artistId) {
      throw new Error("Cộng đồng không thuộc tài khoản nghệ sĩ đang đăng nhập.");
    }
    renderCommunity(detail);
    signalCommunityLoaded(communityId);
    setStatus("[data-community-status]", "", false);

    try {
      const members = await apiRequest("/api/communities/" + encodeURIComponent(communityId) + "/members", { auth: true });
      renderMembers(members);
    } catch (error) {
      setStatus("[data-members-status]", error.message || "Không thể tải thành viên.", true);
    }

    await loadPosts(activeSection);
  }

  function renderComments(list, comments) {
    list.replaceChildren();
    if (!Array.isArray(comments)) throw new Error("Dữ liệu bình luận không hợp lệ.");
    if (comments.length === 0) {
      const empty = document.createElement("p");
      empty.className = "artist-community-empty";
      empty.textContent = "Chưa có bình luận.";
      list.appendChild(empty);
      return;
    }
    comments.forEach(function (comment) {
      const item = document.createElement("article");
      item.className = "artist-community-comment";
      item.dataset.commentId = String(valueOf(comment, "commentId"));
      const author = document.createElement("strong");
      author.textContent = String(valueOf(comment, "authorName") || "Thành viên");
      const content = document.createElement("p");
      content.textContent = String(valueOf(comment, "content") || "");
      item.append(author, content);
      list.appendChild(item);
    });
  }

  async function toggleComments(postId, card) {
    const panel = card.querySelector("[data-comments-panel]");
    panel.hidden = !panel.hidden;
    if (panel.hidden || panel.dataset.loaded === "true") return;
    const status = panel.querySelector("[data-comment-status]");
    status.textContent = "Đang tải bình luận...";
    try {
      const comments = await apiRequest("/api/posts/" + encodeURIComponent(postId) + "/comments", { auth: true });
      renderComments(panel.querySelector("[data-comment-list]"), comments);
      panel.dataset.loaded = "true";
      status.textContent = "";
      status.classList.remove("is-error");
    } catch (error) {
      status.textContent = error.message || "Không thể tải bình luận.";
      status.classList.add("is-error");
    }
  }

  async function focusRequestedPost(section) {
    if (!requestedPostId || requestedSection !== section) return;
    const card = Array.from(document.querySelectorAll(".artist-community-post"))
      .find(function (item) { return Number(item.dataset.postId) === requestedPostId; });
    if (!card) {
      setStatus("[data-feed-status]", "Không tìm thấy bài viết trong cộng đồng.", true);
      requestedPostId = null;
      requestedCommentId = null;
      return;
    }

    card.tabIndex = -1;
    card.focus({ preventScroll: true });
    card.scrollIntoView({ behavior: "smooth", block: "center" });
    if (requestedCommentId) {
      const panel = card.querySelector("[data-comments-panel]");
      if (panel && panel.hidden) await toggleComments(requestedPostId, card);
      const comment = card.querySelector('[data-comment-id="' + requestedCommentId + '"]');
      if (comment) comment.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    requestedPostId = null;
    requestedCommentId = null;
  }

  async function setPostLike(postId) {
    const post = activePosts.find(function (item) { return String(valueOf(item, "postId")) === String(postId); });
    if (!post) return;
    const currentlyLiked = Boolean(valueOf(post, "likedByMe"));
    try {
      await apiRequest("/api/posts/" + encodeURIComponent(postId) + "/like", {
        method: currentlyLiked ? "DELETE" : "POST",
        auth: true
      });
      await loadPosts(activeSection);
    } catch (error) {
      await showAppMessage(error.message || "Không thể cập nhật lượt thích.", {
        type: "error",
        title: "Không thể thích bài viết"
      });
    }
  }

  async function submitComment(form) {
    const postId = form.dataset.commentForm;
    const input = form.querySelector("input");
    const button = form.querySelector("button");
    const card = form.closest(".artist-community-post");
    button.disabled = true;
    try {
      await apiRequest("/api/posts/" + encodeURIComponent(postId) + "/comments", {
        method: "POST",
        auth: true,
        body: { content: input.value.trim(), parentCommentId: null }
      });
      const post = activePosts.find(function (item) { return String(valueOf(item, "postId")) === String(postId); });
      const count = Number(valueOf(post, "commentCount")) || 0;
      const countLabel = formatCount(count + 1);
      const countNode = card.querySelector("[data-comment-count]");
      if (countNode) countNode.textContent = countLabel;
      const commentButton = card.querySelector("[data-comments-toggle]");
      if (commentButton) commentButton.setAttribute("aria-label", "Bình luận, " + countLabel + " bình luận");
      input.value = "";
      const panel = card.querySelector("[data-comments-panel]");
      panel.dataset.loaded = "";
      panel.hidden = true;
      await toggleComments(postId, card);
    } catch (error) {
      await showAppMessage(error.message || "Không thể gửi bình luận.", {
        type: "error",
        title: "Không thể bình luận"
      });
    } finally {
      button.disabled = false;
    }
  }

  function openRepostDialog(post) {
    sharingPost = post;
    const dialog = document.querySelector("#post-share-dialog");
    setStatus("[data-repost-status]", "", false);
    const artistName = String(valueOf(currentArtist, "name") || "trang nghệ sĩ");
    const sharedAuthor = String(valueOf(post, "authorName") || "Thành viên");
    const sharedContent = String(valueOf(post, "content") || "").trim();
    document.querySelector("[data-repost-dialog-title]").textContent = "Chia sẻ lên trang " + artistName;
    document.querySelector("[data-repost-caption]").value = "";
    document.querySelector("[data-repost-source-author]").textContent = sharedAuthor;
    document.querySelector("[data-repost-source-content]").textContent = sharedContent || "Bài viết có nội dung đa phương tiện.";
    const sourceMedia = document.querySelector("[data-repost-source-media]");
    sourceMedia.replaceChildren();
    const media = renderPostMedia(post);
    if (media.childElementCount > 0) {
      media.classList.add("artist-community-share-preview-media");
      sourceMedia.appendChild(media);
    }
    dialog.showModal();
  }

  async function submitRepost(event) {
    event.preventDefault();
    if (!sharingPost) return;
    const postId = valueOf(sharingPost, "postId");
    const dialog = document.querySelector("#post-share-dialog");
    const submit = dialog.querySelector('[type="submit"]');
    submit.disabled = true;
    try {
      await apiRequest("/api/posts/" + encodeURIComponent(postId) + "/repost", {
        method: "POST",
        auth: true,
        body: { caption: document.querySelector("[data-repost-caption]").value.trim() }
      });
      dialog.close();
      sharingPost = null;
      await activateTab("Artist");
      setStatus("[data-feed-status]", "Đã chia sẻ bài viết lên trang nghệ sĩ.", false);
    } catch (error) {
      setStatus("[data-repost-status]", error.message || "Không thể chia sẻ bài viết.", true);
    } finally {
      submit.disabled = false;
    }
  }

  function sharePost(postId) {
    const post = activePosts.find(function (item) { return String(valueOf(item, "postId")) === String(postId); });
    if (!post || String(valueOf(post, "section") || "").toLowerCase() !== "fan") return;
    openRepostDialog(post);
  }

  function openPostEditor(post) {
    editingPost = post;
    document.querySelector("#post-edit-content").value = String(valueOf(post, "content") || "");
    document.querySelector("#post-edit-dialog").showModal();
  }

  async function saveEditedPost(event) {
    event.preventDefault();
    if (!editingPost) return;
    const postId = valueOf(editingPost, "postId");
    const button = event.currentTarget.querySelector('[type="submit"]');
    button.disabled = true;
    try {
      await apiRequest("/api/posts/" + encodeURIComponent(postId), {
        method: "PUT",
        auth: true,
        body: {
          section: "Artist",
          content: document.querySelector("#post-edit-content").value.trim(),
          media: makeMediaRequest(editingPost)
        }
      });
      document.querySelector("#post-edit-dialog").close();
      await loadPosts("Artist");
    } catch (error) {
      await showAppMessage(error.message || "Không thể cập nhật bài viết.", {
        type: "error",
        title: "Không thể cập nhật"
      });
    } finally {
      button.disabled = false;
    }
  }

  async function createArtistPost(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const content = form.querySelector("#artist-post-content").value.trim();
    const imageInput = form.querySelector("[data-post-image-input]");
    const imageFile = imageInput.files && imageInput.files[0];
    if (!content && !imageFile) {
      setStatus("[data-create-post-status]", "Hãy nhập nội dung bài viết trước khi đăng.", true);
      return;
    }
    const button = form.querySelector('[type="submit"]');
    button.disabled = true;
    setStatus("[data-create-post-status]", "Đang đăng bài...", false);
    try {
      let media = [];
      if (imageFile) {
        const uploaded = await uploadArtistImage(imageFile);
        media = [{ mediaType: "Image", mediaUrl: uploaded.url }];
      }
      const created = await apiRequest("/api/communities/" + encodeURIComponent(communityId) + "/posts", {
        method: "POST",
        auth: true,
        body: { section: "Artist", content: content, media: media }
      });
      form.reset();
      clearComposerImage();
      await loadPosts("Artist");
      const postId = valueOf(created, "postId");
      setStatus(
        "[data-create-post-status]",
        postId ? "Đã lưu bài viết #" + postId + " vào máy chủ." : "Bài viết đã được lưu vào máy chủ.",
        false
      );
      document.querySelector("[data-create-post-status]").classList.add("is-success");
    } catch (error) {
      setStatus("[data-create-post-status]", error.message || "Không thể đăng bài.", true);
    } finally {
      button.disabled = false;
    }
  }

  function clearComposerImage() {
    const input = document.querySelector("[data-post-image-input]");
    const preview = document.querySelector("[data-post-image-preview]");
    const image = document.querySelector("[data-post-image-preview-image]");
    const name = document.querySelector("[data-post-image-name]");
    const previewUrl = input.dataset.previewUrl;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    delete input.dataset.previewUrl;
    input.value = "";
    image.removeAttribute("src");
    preview.hidden = true;
    name.textContent = "";
  }

  function previewComposerImage(event) {
    const input = event.currentTarget;
    const file = input.files && input.files[0];
    const preview = document.querySelector("[data-post-image-preview]");
    const image = document.querySelector("[data-post-image-preview-image]");
    const name = document.querySelector("[data-post-image-name]");
    const oldPreviewUrl = input.dataset.previewUrl;
    if (oldPreviewUrl) URL.revokeObjectURL(oldPreviewUrl);
    delete input.dataset.previewUrl;
    preview.hidden = true;
    image.removeAttribute("src");
    name.textContent = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      input.value = "";
      setStatus("[data-create-post-status]", "Vui lòng chọn tệp hình ảnh.", true);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      input.value = "";
      setStatus("[data-create-post-status]", "Ảnh cần có dung lượng tối đa 5 MB.", true);
      return;
    }
    const previewUrl = URL.createObjectURL(file);
    input.dataset.previewUrl = previewUrl;
    image.src = previewUrl;
    preview.hidden = false;
    name.textContent = file.name;
    setStatus("[data-create-post-status]", "Ảnh đã sẵn sàng để tải lên cùng bài viết.", false);
  }

  function openCommunityEditor(mode) {
    const dialog = document.querySelector("#community-edit-dialog");
    const title = dialog.querySelector("[data-edit-dialog-title]");
    const textLabel = dialog.querySelector("[data-edit-text-label]");
    const textInput = dialog.querySelector("#community-edit-text");
    const urlLabel = dialog.querySelector("[data-edit-url-label]");
    const urlInput = dialog.querySelector("#community-edit-url");
    dialog.dataset.editMode = mode;
    textLabel.hidden = mode === "cover";
    textInput.hidden = mode === "cover";
    urlLabel.hidden = mode !== "cover";
    urlInput.hidden = mode !== "cover";
    if (mode === "description") {
      title.textContent = "Chỉnh sửa giới thiệu";
      textLabel.textContent = "Giới thiệu cộng đồng";
      textInput.value = String(valueOf(community, "description") || "");
    } else if (mode === "rules") {
      title.textContent = "Chỉnh sửa quy tắc nhóm";
      textLabel.textContent = "Mỗi quy tắc một dòng";
      textInput.value = previewRules.join("\n");
    } else {
      title.textContent = "Đổi ảnh bìa cộng đồng";
      urlInput.value = String(valueOf(community, "cover") || valueOf(community, "coverUrl") || "");
    }
    dialog.showModal();
  }

  async function applyCommunityPreview(event) {
    event.preventDefault();
    const dialog = document.querySelector("#community-edit-dialog");
    const mode = dialog.dataset.editMode;
    let description = String(valueOf(community, "description") || "");
    let cover = String(valueOf(community, "cover") || valueOf(community, "coverUrl") || "");
    let rules = previewRules.slice();
    if (mode === "description") {
      description = document.querySelector("#community-edit-text").value.trim();
    } else if (mode === "rules") {
      rules = document.querySelector("#community-edit-text").value.split(/\r?\n/).map(function (rule) { return rule.trim(); }).filter(Boolean);
    } else if (mode === "cover") {
      const url = document.querySelector("#community-edit-url").value.trim();
      if (url && !mediaUrl(url)) {
        await showAppMessage("URL ảnh bìa phải dùng HTTPS hoặc cùng tên miền.", {
          type: "error",
          title: "URL không hợp lệ"
        });
        return;
      }
      cover = url;
    }
    const submit = dialog.querySelector('[type="submit"]');
    submit.disabled = true;
    try {
      const result = await apiRequest("/api/communities/" + encodeURIComponent(communityId), {
        method: "PUT", auth: true, body: { description: description, cover: cover, rules: rules }
      });
      community.description = result.description;
      community.cover = result.cover;
      community.rules = result.rules;
      renderCommunity(community);
      dialog.close();
      setStatus("[data-community-status]", "Đã lưu thông tin cộng đồng.", false);
    } catch (error) {
      setStatus("[data-community-status]", error.message || "Không thể lưu thông tin cộng đồng.", true);
    } finally {
      submit.disabled = false;
    }
  }

  async function handlePostAction(event) {
    const target = event.target.closest("button");
    if (!target) return;
    const postId = target.dataset.postId || target.dataset.postEdit || target.dataset.postDelete || target.dataset.postHide;
    if (!postId) return;
    const post = activePosts.find(function (item) { return String(valueOf(item, "postId")) === String(postId); });
    if (!post) return;

    if (target.hasAttribute("data-post-edit")) {
      openPostEditor(post);
    } else if (target.hasAttribute("data-post-delete")) {
      if (!window.confirm("Bạn có chắc muốn xóa bài viết này?")) return;
      target.disabled = true;
      try {
        await apiRequest("/api/posts/" + encodeURIComponent(postId), { method: "DELETE", auth: true });
        await loadPosts("Artist");
      } catch (error) {
        await showAppMessage(error.message || "Không thể xóa bài viết.", { type: "error", title: "Không thể xóa" });
      } finally {
        target.disabled = false;
      }
    } else if (target.hasAttribute("data-post-hide")) {
      target.disabled = true;
      try {
        const status = String(valueOf(post, "status") || "Visible").toLowerCase() === "hidden" ? "Visible" : "Hidden";
        await apiRequest("/api/posts/" + encodeURIComponent(postId) + "/status", {
          method: "PUT", auth: true, body: { status: status }
        });
        await loadPosts("Artist");
      } catch (error) {
        await showAppMessage(error.message || "Không thể cập nhật trạng thái bài viết.", { type: "error", title: "Không thể cập nhật" });
      } finally {
        target.disabled = false;
      }
    }
    const menu = target.closest("details");
    if (menu) menu.open = false;
  }

  function activateTab(section) {
    activeSection = section;
    document.querySelectorAll("[data-community-tab]").forEach(function (button) {
      const active = button.dataset.communityTab === section;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-selected", String(active));
      button.tabIndex = active ? 0 : -1;
    });
    document.querySelectorAll("[data-posts-panel]").forEach(function (panel) {
      panel.hidden = panel.dataset.postsPanel !== section;
    });
    return loadPosts(section);
  }

  function init() {
    const params = new URLSearchParams(window.location.search);
    const query = params.get("q") || "";
    searchQuery = query.toLocaleLowerCase("vi");
    document.querySelector("#artist-panel-search-input").value = query;
    const section = params.get("section");
    if (section && ["Fan", "Artist"].includes(section)) activeSection = section;
    requestedSection = activeSection;
    const postId = Number(params.get("post"));
    requestedPostId = Number.isSafeInteger(postId) && postId > 0 ? postId : null;
    const commentMatch = window.location.hash.match(/^#comment-(\d+)$/);
    requestedCommentId = commentMatch ? Number(commentMatch[1]) : null;
    document.querySelectorAll("[data-community-tab]").forEach(function (button) {
      const active = button.dataset.communityTab === activeSection;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-selected", String(active));
      button.tabIndex = active ? 0 : -1;
    });
    document.querySelectorAll("[data-posts-panel]").forEach(function (panel) {
      panel.hidden = panel.dataset.postsPanel !== activeSection;
    });

    document.querySelectorAll("[data-community-tab]").forEach(function (button) {
      button.addEventListener("click", function () { activateTab(button.dataset.communityTab); });
    });
    document.querySelector("[data-artist-post-form]").addEventListener("submit", createArtistPost);
    document.querySelector("[data-post-add-image]").addEventListener("click", function () {
      document.querySelector("[data-post-image-input]").click();
    });
    document.querySelector("[data-post-image-input]").addEventListener("change", previewComposerImage);
    document.querySelector("[data-post-remove-image]").addEventListener("click", function () {
      clearComposerImage();
      setStatus("[data-create-post-status]", "", false);
    });
    document.querySelector("[data-post-edit-form]").addEventListener("submit", saveEditedPost);
    document.querySelector("[data-post-share-form]").addEventListener("submit", submitRepost);
    document.querySelector("[data-community-edit-form]").addEventListener("submit", applyCommunityPreview);
    document.querySelector("[data-close-editor]").addEventListener("click", function () {
      document.querySelector("#community-edit-dialog").close();
    });
    document.querySelector("[data-close-post-editor]").addEventListener("click", function () {
      document.querySelector("#post-edit-dialog").close();
    });
    document.querySelector("[data-close-post-share]").addEventListener("click", function () {
      document.querySelector("#post-share-dialog").close();
      setStatus("[data-repost-status]", "", false);
      sharingPost = null;
    });
    document.querySelector("[data-edit-about]").addEventListener("click", function () { openCommunityEditor("description"); });
    document.querySelector("[data-edit-rules]").addEventListener("click", function () { openCommunityEditor("rules"); });
    document.querySelector("[data-edit-cover]").addEventListener("click", function () { openCommunityEditor("cover"); });

    document.querySelectorAll("[data-community-posts], [data-artist-posts]").forEach(function (list) {
      list.addEventListener("click", function (event) {
        const likeButton = event.target.closest("[data-post-like]");
        const commentsButton = event.target.closest("[data-comments-toggle]");
        const shareButton = event.target.closest("[data-post-share]");
        if (likeButton) {
          setPostLike(likeButton.dataset.postLike);
        } else if (commentsButton) {
          toggleComments(commentsButton.dataset.commentsToggle, commentsButton.closest(".artist-community-post"));
        } else if (shareButton) {
          sharePost(shareButton.dataset.postShare);
        } else {
          handlePostAction(event);
        }
      });
      list.addEventListener("submit", function (event) {
        if (event.target.matches("[data-comment-form]")) {
          event.preventDefault();
          submitComment(event.target);
        }
      });
    });

    window.addEventListener("artist-panel-search", function (event) {
      searchQuery = String(event.detail.query || "").toLocaleLowerCase("vi");
      applySearch();
    });
    window.addEventListener("storage", function (event) {
      if (event.key === "owniverse_community_posts_updated" && communityId) loadPosts(activeSection);
    });
    loadCommunity().catch(function (error) {
      signalCommunityLoaded(null);
      setStatus("[data-community-status]", error.message || "Không thể tải cộng đồng.", true);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
