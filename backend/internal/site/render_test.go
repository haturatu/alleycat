package site

import (
	"encoding/json"
	"os"
	"strings"
	"testing"
)

type renderPostCase struct {
	Name           string         `json:"name"`
	Settings       SettingsRecord `json:"settings"`
	Post           PostRecord     `json:"post"`
	MustContain    []string       `json:"must_contain"`
	MustNotContain []string       `json:"must_not_contain"`
}

func loadRenderPostCases(t *testing.T) []renderPostCase {
	t.Helper()

	data, err := os.ReadFile("testdata/render_post_cases.json")
	if err != nil {
		t.Fatalf("read render fixtures: %v", err)
	}
	var fixtures []renderPostCase
	if err := json.Unmarshal(data, &fixtures); err != nil {
		t.Fatalf("unmarshal render fixtures: %v", err)
	}
	return fixtures
}

func TestHighlightStylesheets(t *testing.T) {
	t.Parallel()

	dark, light := highlightStylesheets(SettingsRecord{HighlightTheme: "dracula"})
	if !strings.Contains(dark, "dracula") {
		t.Fatalf("dark stylesheet = %q, want dracula theme", dark)
	}
	if !strings.Contains(light, "github.min.css") {
		t.Fatalf("light stylesheet = %q, want github fallback", light)
	}
}

func TestAsyncStylesheetTagUsesStylesheetLink(t *testing.T) {
	t.Parallel()

	got := asyncStylesheetTag("/styles.css?defer=1")
	want := `<link rel="stylesheet" href="/styles.css?defer=1">`
	if got != want {
		t.Fatalf("asyncStylesheetTag() = %q, want %q", got, want)
	}
	if strings.Contains(got, "onload=") {
		t.Fatalf("asyncStylesheetTag() must not emit an inline event handler: %q", got)
	}
}

func TestRenderHeadRespectsFeatureFlags(t *testing.T) {
	t.Parallel()

	settings := defaultSettings()
	settings.SiteName = "Alleycat"
	settings.SiteLanguage = "en"
	settings.EnableAnalytics = true
	settings.AnalyticsURL = "https://analytics.example/script.js"
	settings.AnalyticsSiteID = "site-1"
	settings.EnableAds = true
	settings.AdsClient = "ca-pub-123"
	settings.EnableCodeHighlight = false

	html := renderHead("Home", settings)
	if !strings.Contains(html, settings.AnalyticsURL) {
		t.Fatalf("renderHead should include analytics script")
	}
	if !strings.Contains(html, settings.AdsClient) {
		t.Fatalf("renderHead should include ads script")
	}
	if strings.Contains(html, "highlight.min.js") {
		t.Fatalf("renderHead should omit highlight assets when disabled")
	}
	if !strings.Contains(html, `<meta name="robots" content="max-image-preview:large" />`) {
		t.Fatalf("renderHead should include robots max-image-preview meta tag")
	}
}

func TestRenderHeadIncludesCustomHTMLAfterPageMetadata(t *testing.T) {
	t.Parallel()

	settings := SettingsRecord{
		HeadHTML: `<meta name="site-verification" content="abc">
<link rel="stylesheet" href="/custom.css?theme=light&amp;lang=en">`,
	}
	canonical := `<link rel="canonical" href="https://example.com/post/">`
	html := renderHeadWithExtras("Post", settings, canonical)
	if !strings.Contains(html, canonical+"\n    "+settings.HeadHTML+"\n  </head>") {
		t.Fatal("custom HTML should appear unescaped after page metadata and before the closing head tag")
	}
	if strings.Count(html, settings.HeadHTML) != 1 {
		t.Fatal("custom HTML should appear exactly once")
	}

	settings.HeadHTML = " \t\n"
	if got, want := renderHeadWithExtras("Post", settings, canonical), renderHeadWithExtras("Post", SettingsRecord{}, canonical); got != want {
		t.Fatal("blank custom HTML should leave the generated head unchanged")
	}
}

func TestSanitizeBodyHTMLRemovesActiveContent(t *testing.T) {
	clean := sanitizeBodyHTML(`<p>safe</p><img src="https://cdn.example/image.png" onerror="alert(1)"><script>alert(1)</script><a href="javascript:alert(1)">link</a>`)
	if !strings.Contains(clean, `<p>safe</p>`) || !strings.Contains(clean, `src="https://cdn.example/image.png"`) {
		t.Fatalf("sanitized body lost safe content: %q", clean)
	}
	for _, forbidden := range []string{"<script", "onerror", "javascript:"} {
		if strings.Contains(strings.ToLower(clean), forbidden) {
			t.Fatalf("sanitized body contains %q: %q", forbidden, clean)
		}
	}
}

func TestSanitizeBodyHTMLPreservesSafePresentation(t *testing.T) {
	clean := sanitizeBodyHTML(`<div id="notice" class="markdown-alert markdown-alert-note"><span class="hljs-keyword" style="color: #933; font-weight: 700; position: fixed;">safe</span></div>`)
	for _, preserved := range []string{`id="notice"`, `class="markdown-alert markdown-alert-note"`, `class="hljs-keyword"`, `color: #933`, `font-weight: 700`} {
		if !strings.Contains(clean, preserved) {
			t.Fatalf("sanitized body lost safe presentation %q: %q", preserved, clean)
		}
	}
	if strings.Contains(clean, "position:") {
		t.Fatalf("sanitized body retained disallowed layout style: %q", clean)
	}
}

func TestRenderHeadOmitsDisabledFeedAlternates(t *testing.T) {
	t.Parallel()

	settings := defaultSettings()
	settings.EnableFeedXML = false
	settings.EnableFeedJSON = false

	html := renderHead("Home", settings)
	if strings.Contains(html, `/feed.xml`) {
		t.Fatalf("renderHead should omit xml feed alternate when disabled")
	}
	if strings.Contains(html, `/feed.json`) {
		t.Fatalf("renderHead should omit json feed alternate when disabled")
	}
}

func TestRenderFeedLinkListRespectsEnabledFeeds(t *testing.T) {
	t.Parallel()

	settings := defaultSettings()
	settings.EnableFeedXML = true
	settings.EnableFeedJSON = false

	got := renderFeedLinkList(settings)
	if !strings.Contains(got, `/feed.xml`) {
		t.Fatalf("renderFeedLinkList should include enabled xml feed")
	}
	if strings.Contains(got, `/feed.json`) {
		t.Fatalf("renderFeedLinkList should omit disabled json feed")
	}

	settings.EnableFeedXML = false
	got = renderFeedLinkList(settings)
	if got != "" {
		t.Fatalf("renderFeedLinkList should be empty when all feeds disabled, got %q", got)
	}
}

func TestParseArchiveRoute(t *testing.T) {
	t.Parallel()

	tests := []struct {
		path  string
		want  archiveRoute
		label string
	}{
		{
			label: "root",
			path:  "/archive/",
			want:  archiveRoute{pageNumber: 1, basePath: "/archive", filter: `published = true`, title: "Archive"},
		},
		{
			label: "root-page",
			path:  "/archive/3/",
			want:  archiveRoute{pageNumber: 3, basePath: "/archive", filter: `published = true`, title: "Archive"},
		},
		{
			label: "tag",
			path:  "/archive/go/",
			want:  archiveRoute{pageNumber: 1, basePath: "/archive/go", filter: `published = true && tags ~ "go"`, title: "tag: go"},
		},
		{
			label: "category",
			path:  "/archive/category/news/",
			want:  archiveRoute{pageNumber: 1, basePath: "/archive/category/news", filter: `published = true && category = "news"`, title: "category: news"},
		},
		{
			label: "category-falls-back-to-tag",
			path:  "/archive/category/",
			want:  archiveRoute{pageNumber: 1, basePath: "/archive/category", filter: `published = true && tags ~ "category"`, title: "tag: category"},
		},
	}

	for _, tt := range tests {
		tt := tt
		t.Run(tt.label, func(t *testing.T) {
			t.Parallel()
			if got := parseArchiveRoute(tt.path); got != tt.want {
				t.Fatalf("parseArchiveRoute(%q) = %#v, want %#v", tt.path, got, tt.want)
			}
		})
	}
}

func TestResolvePublishedPost(t *testing.T) {
	t.Parallel()

	ctx := &snapshotBuildContext{
		postBySlug: map[string]PostRecord{
			"hello": {ID: "p1", Slug: "hello", Title: "Hello"},
		},
		translationByKey: map[string]PostTranslationRecord{
			"en|hello": {ID: "t1", SourcePost: "p1", Locale: "en", Slug: "hello", Title: "Hello EN"},
		},
	}

	if err := withSnapshotBuildContext(ctx, func() error {
		resolved := resolvePublishedPost("hello", "")
		if resolved == nil || resolved.post == nil || resolved.translation != nil || resolved.post.Title != "Hello" {
			t.Fatalf("unexpected base resolved post: %#v", resolved)
		}

		resolved = resolvePublishedPost("hello", "en")
		if resolved == nil || resolved.post == nil || resolved.translation == nil || resolved.post.Title != "Hello EN" {
			t.Fatalf("unexpected localized resolved post: %#v", resolved)
		}
		return nil
	}); err != nil {
		t.Fatalf("withSnapshotBuildContext: %v", err)
	}
}

func TestLoadPostFamilyFallsBackToProvidedPost(t *testing.T) {
	t.Parallel()

	fallback := &PostRecord{ID: "p1", Slug: "hello", Title: "Fallback"}
	ctx := &snapshotBuildContext{
		postByID: map[string]PostRecord{},
		translationsBySource: map[string][]PostTranslationRecord{
			"p1": {
				{ID: "t1", SourcePost: "p1", Locale: "en", Slug: "hello", Title: "Hello EN"},
				{ID: "t2", SourcePost: "p1", Locale: "fr", Slug: "bonjour", Title: "Bonjour"},
			},
		},
	}

	settings := SettingsRecord{TranslationLocales: "en"}
	if err := withSnapshotBuildContext(ctx, func() error {
		sourcePost, translations := loadPostFamily("p1", fallback, settings)
		if sourcePost == nil || sourcePost.Title != "Fallback" {
			t.Fatalf("unexpected source post: %#v", sourcePost)
		}
		if len(translations) != 1 || translations[0].Locale != "en" {
			t.Fatalf("unexpected translations: %#v", translations)
		}
		return nil
	}); err != nil {
		t.Fatalf("withSnapshotBuildContext: %v", err)
	}
}

func TestBuildTOC(t *testing.T) {
	t.Parallel()

	body, toc := buildTOC("<h2>Intro</h2><p>x</p><h3>Details</h3>", true)
	if !strings.Contains(body, `id="intro"`) {
		t.Fatalf("body = %q, want generated intro heading id", body)
	}
	if !strings.Contains(body, `id="details"`) {
		t.Fatalf("body = %q, want generated details heading id", body)
	}
	if !strings.Contains(toc, "#intro") || !strings.Contains(toc, "#details") {
		t.Fatalf("toc = %q, want links to generated heading ids", toc)
	}
}

func TestBuildTOCUnescapesHeadingEntities(t *testing.T) {
	t.Parallel()

	_, toc := buildTOC("<h2>2014年10月14日 EPSON &gt; マルチフォトカラリオ EP-801A</h2>", true)
	if !strings.Contains(toc, "2014年10月14日 EPSON &gt; マルチフォトカラリオ EP-801A") {
		t.Fatalf("toc = %q, want escaped display text for literal > character", toc)
	}
	if strings.Contains(toc, "&amp;gt;") {
		t.Fatalf("toc = %q, should not double-escape heading entities", toc)
	}
}

func TestRenderPostTags(t *testing.T) {
	t.Parallel()

	html := renderPostTags([]string{"go", "testing"}, true)
	if !strings.Contains(html, `/archive/go/`) || !strings.Contains(html, `testing`) {
		t.Fatalf("renderPostTags output missing tags: %q", html)
	}
	if hidden := renderPostTags([]string{"go"}, false); hidden != "" {
		t.Fatalf("renderPostTags should be empty when hidden, got %q", hidden)
	}
}

func TestRenderPostListEscapesExcerpt(t *testing.T) {
	t.Parallel()

	got := renderPostList([]PostRecord{
		{
			Title:   "Unsafe excerpt",
			Slug:    "unsafe-excerpt",
			Excerpt: `<img src=x onerror=alert(1)>`,
		},
	}, false, 160)

	if strings.Contains(got, `<img src=x onerror=alert(1)>`) {
		t.Fatalf("renderPostList should not render raw excerpt HTML: %q", got)
	}
	if !strings.Contains(got, `&lt;img src=x onerror=alert(1)&gt;`) {
		t.Fatalf("renderPostList should escape excerpt HTML: %q", got)
	}
}

func TestRenderCommentsSection(t *testing.T) {
	t.Parallel()

	if got := renderCommentsSection(SettingsRecord{}); got != "" {
		t.Fatalf("comments should be empty when disabled, got %q", got)
	}

	settings := SettingsRecord{
		EnableComments:    true,
		CommentsScriptTag: `<script src="https://giscus.app/client.js"></script>`,
	}
	got := renderCommentsSection(settings)
	if !strings.Contains(got, "giscus.app/client.js") {
		t.Fatalf("comments section missing script: %q", got)
	}
}

func TestRenderRelatedPosts(t *testing.T) {
	t.Parallel()

	got := renderRelatedPosts([]PostRecord{{Title: "One", Slug: "one"}}, "/posts/")
	if !strings.Contains(got, "/posts/one/") || !strings.Contains(got, "Related Posts") {
		t.Fatalf("renderRelatedPosts output = %q", got)
	}
}

func TestRenderPageFromRecord(t *testing.T) {
	t.Parallel()

	settings := defaultSettings()
	page := &PageRecord{Title: "About", Body: "<p>Hello</p>"}
	html, ok := renderPageFromRecord(page, settings)
	if !ok {
		t.Fatalf("renderPageFromRecord should succeed")
	}
	if !strings.Contains(html, "<h1 class=\"post-title\">About</h1>") {
		t.Fatalf("page output missing title: %q", html)
	}
}

func TestRenderPostFromInputRespectsFlags(t *testing.T) {
	t.Parallel()

	for _, fixture := range loadRenderPostCases(t) {
		fixture := fixture
		t.Run(fixture.Name, func(t *testing.T) {
			t.Parallel()

			settings := defaultSettings()
			settings.ShowCategories = fixture.Settings.ShowCategories
			settings.ShowTags = fixture.Settings.ShowTags
			settings.ShowRelatedPosts = fixture.Settings.ShowRelatedPosts
			settings.EnableComments = fixture.Settings.EnableComments
			settings.CommentsScriptTag = fixture.Settings.CommentsScriptTag
			settings.ShowToc = fixture.Settings.ShowToc
			settings.TranslationSourceLocale = fixture.Settings.TranslationSourceLocale
			settings.SiteLanguage = fixture.Settings.SiteLanguage

			input := &postRenderInput{post: &fixture.Post}

			html, ok := renderPostFromInput(input, settings)
			if !ok {
				t.Fatalf("renderPostFromInput should succeed")
			}

			for _, token := range fixture.MustContain {
				if !strings.Contains(html, token) {
					t.Fatalf("post output missing %q: %q", token, html)
				}
			}
			for _, token := range fixture.MustNotContain {
				if strings.Contains(html, token) {
					t.Fatalf("post output should not contain %q: %q", token, html)
				}
			}
		})
	}
}

func TestRenderPostFromInputAddsOGImageMetaWhenEnabled(t *testing.T) {
	t.Parallel()

	settings := defaultSettings()
	settings.SiteName = "Alleycat"
	settings.SiteLanguage = "ja"
	settings.SiteURL = "https://example.com"
	settings.EnableOGPImageGeneration = true

	input := &postRenderInput{
		post: &PostRecord{
			ID:          "post-og",
			Title:       "Share Title",
			Slug:        "share-title",
			Body:        "<p>Body without inline image.</p>",
			Excerpt:     "Custom excerpt",
			Published:   true,
			PublishedAt: "2026-03-22T10:11:12Z",
		},
	}

	html, ok := renderPostFromInput(input, settings)
	if !ok {
		t.Fatalf("renderPostFromInput should succeed")
	}
	if !strings.Contains(html, `property="og:image" content="https://example.com/og/ja/posts/share-title.png"`) {
		t.Fatalf("post output missing generated og:image meta: %q", html)
	}
	if !strings.Contains(html, `name="twitter:card" content="summary_large_image"`) {
		t.Fatalf("post output missing twitter large image card meta: %q", html)
	}
}

func TestRenderPostFromInputAddsLocalizedOGImageMetaWhenLocalized(t *testing.T) {
	t.Parallel()

	settings := defaultSettings()
	settings.SiteName = "Alleycat"
	settings.SiteLanguage = "ja"
	settings.SiteURL = "https://example.com"
	settings.EnableOGPImageGeneration = true

	input := &postRenderInput{
		locale: "en",
		post: &PostRecord{
			ID:      "post-og-en",
			Title:   "Share Title",
			Slug:    "share-title",
			Body:    "<p>Localized body</p>",
			Excerpt: "Localized excerpt",
		},
		translation: &PostTranslationRecord{
			ID:         "translation-og-en",
			SourcePost: "post-og-source",
			Locale:     "en",
			Title:      "Share Title",
			Slug:       "share-title",
			Body:       "<p>Localized body</p>",
			Excerpt:    "Localized excerpt",
			Published:  true,
		},
	}

	html, ok := renderPostFromInput(input, settings)
	if !ok {
		t.Fatalf("renderPostFromInput should succeed")
	}
	if !strings.Contains(html, `property="og:image" content="https://example.com/og/en/posts/share-title.png"`) {
		t.Fatalf("localized post output missing localized og:image meta: %q", html)
	}
}
