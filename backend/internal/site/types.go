package site

import (
	"sync"
	"time"
)

type PBList[T any] struct {
	Items      []T `json:"items"`
	Page       int `json:"page"`
	PerPage    int `json:"perPage"`
	TotalItems int `json:"totalItems"`
	TotalPages int `json:"totalPages"`
}

type settingsCacheEntry struct {
	expiresAt time.Time
	value     SettingsRecord
}

type PostRecord struct {
	ID            string      `json:"id"`
	Title         string      `json:"title"`
	Slug          string      `json:"slug"`
	Body          string      `json:"body"`
	Content       string      `json:"content"`
	Excerpt       string      `json:"excerpt"`
	Tags          string      `json:"tags"`
	Category      string      `json:"category"`
	Published     bool        `json:"published"`
	PublishedAt   string      `json:"published_at"`
	Date          string      `json:"date"`
	Author        string      `json:"author"`
	FeaturedImage string      `json:"featured_image"`
	Created       string      `json:"created"`
	Updated       string      `json:"updated"`
	Expand        *PostExpand `json:"expand"`
}

type AuthorRecord struct {
	ID   string `json:"id"`
	Name string `json:"name"`
	Role string `json:"role"`
}

type PostExpand struct {
	Author *AuthorRecord `json:"author"`
}

type PostTranslationRecord struct {
	ID              string      `json:"id"`
	SourcePost      string      `json:"source_post"`
	Locale          string      `json:"locale"`
	Title           string      `json:"title"`
	Slug            string      `json:"slug"`
	Body            string      `json:"body"`
	Excerpt         string      `json:"excerpt"`
	Tags            string      `json:"tags"`
	Category        string      `json:"category"`
	Published       bool        `json:"published"`
	PublishedAt     string      `json:"published_at"`
	TranslationDone bool        `json:"translation_done"`
	Author          string      `json:"author"`
	FeaturedImage   string      `json:"featured_image"`
	Created         string      `json:"created"`
	Updated         string      `json:"updated"`
	Expand          *PostExpand `json:"expand"`
}

type PageRecord struct {
	ID          string `json:"id"`
	Title       string `json:"title"`
	Slug        string `json:"slug"`
	URL         string `json:"url"`
	Body        string `json:"body"`
	Content     string `json:"content"`
	MenuVisible bool   `json:"menuVisible"`
	MenuOrder   int    `json:"menuOrder"`
	MenuTitle   string `json:"menuTitle"`
	Published   bool   `json:"published"`
	PublishedAt string `json:"published_at"`
	Date        string `json:"date"`
}

type SettingsRecord struct {
	ID                       string `json:"id"`
	SiteName                 string `json:"site_name"`
	Description              string `json:"description"`
	WelcomeText              string `json:"welcome_text"`
	HomeTopImage             string `json:"home_top_image"`
	HomeTopImageAlt          string `json:"home_top_image_alt"`
	HeadHTML                 string `json:"head_html"`
	FooterHTML               string `json:"footer_html"`
	Theme                    string `json:"theme"`
	SiteURL                  string `json:"site_url"`
	SiteLanguage             string `json:"site_language"`
	EnableFeedXML            bool   `json:"enable_feed_xml"`
	EnableFeedJSON           bool   `json:"enable_feed_json"`
	EnableOGPImageGeneration bool   `json:"enable_ogp_image_generation"`
	FeedItemsLimit           int    `json:"feed_items_limit"`
	EnableAnalytics          bool   `json:"enable_analytics"`
	AnalyticsURL             string `json:"analytics_url"`
	AnalyticsSiteID          string `json:"analytics_site_id"`
	EnableAds                bool   `json:"enable_ads"`
	AdsClient                string `json:"ads_client"`
	EnableComments           bool   `json:"enable_comments"`
	CommentsScriptTag        string `json:"comments_script_tag"`
	EnableCodeHighlight      bool   `json:"enable_code_highlight"`
	HighlightTheme           string `json:"highlight_theme"`
	ArchivePageSize          int    `json:"archive_page_size"`
	ExcerptLength            int    `json:"excerpt_length"`
	HomePageSize             int    `json:"home_page_size"`
	ShowToc                  bool   `json:"show_toc"`
	ShowArchiveTags          bool   `json:"show_archive_tags"`
	ShowTags                 bool   `json:"show_tags"`
	ShowCategories           bool   `json:"show_categories"`
	ShowRelatedPosts         bool   `json:"show_related_posts"`
	ShowArchiveSearch        bool   `json:"show_archive_search"`
	EnablePostTranslation    bool   `json:"enable_post_translation"`
	TranslationProvider      string `json:"translation_provider"`
	TranslationSourceLocale  string `json:"translation_source_locale"`
	TranslationLocales       string `json:"translation_locales"`
	TranslationModel         string `json:"translation_model"`
	TranslationRequestsPM    int    `json:"translation_requests_per_minute"`
	GeminiAPIKey             string `json:"gemini_api_key"`
}

type MediaRecord struct {
	ID      string `json:"id"`
	File    string `json:"file"`
	Caption string `json:"caption"`
	Path    string `json:"path"`
}

type archiveListing struct {
	posts     []PostRecord
	pageCount int
}

type snapshotBuildContext struct {
	postIndexesOnce      sync.Once
	postIndexes          map[string]snapshotPostIndex
	settings             SettingsRecord
	menu                 []PageRecord
	publishedPosts       []PostRecord
	publishedPages       []PageRecord
	tags                 []string
	categories           []string
	postBySlug           map[string]PostRecord
	postByID             map[string]PostRecord
	pageByURL            map[string]PageRecord
	translationByKey     map[string]PostTranslationRecord
	translationsBySource map[string][]PostTranslationRecord
	translationsByLocale map[string][]PostTranslationRecord
	postsByTag           map[string][]PostRecord
	postsByCategory      map[string][]PostRecord
	archiveIndex         map[string]archiveListing
}

type localizedPostResult struct {
	post        *PostRecord
	translation *PostTranslationRecord
}

type postRenderInput struct {
	path        string
	locale      string
	slug        string
	post        *PostRecord
	translation *PostTranslationRecord
}

type archiveRoute struct {
	pageNumber int
	basePath   string
	filter     string
	title      string
}
