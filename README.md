# offsec1337 blog

I write blogs about cyber security and IT in my free time ;


## How to contribute

### 1. Fork and clone

```bash
git clone https://github.com/YOUR-USERNAME/offsec1337.git
cd offsec1337
```

### 2. Preview locally

Just open `index.html` in your browser, or run a local server for full
functionality (search/homepage list use `fetch`, which some browsers block
on `file://`):

```bash
python3 -m http.server 8080
```
Then visit `http://localhost:8080`.

### 3. Add a new post

1. Copy `posts/_TEMPLATE.html` to `posts/your-post-slug.html`
   (lowercase, dashes instead of spaces).
2. In the new file, replace the placeholders:
   - `<title>YOUR POST TITLE HERE :: offsec1337</title>`
   - `<time datetime="YYYY-MM-DD">Month DD, YYYY</time>` (e.g. `datetime="2026-12-20">Dec 20, 2026`)
   - `<h1>YOUR POST TITLE HERE</h1>`

   Then write the post inside `<div class="post-body">`. It's plain HTML: `<p>`, `<h2>`, `<h3>`,
   `<ul>`, `<pre><code>` for code blocks, and `<img>` for images. You are free to add your name
   as Author and social media links. Your `<h2>`/`<h3>` headings automatically build the
   "On this page" sidebar. Inside code blocks write `<` as `&lt;` and `>` as `&gt;`,
   otherwise the browser hides them.
3. Add a matching entry to `js/posts.json`:
```json
   {
     "title": "Your Post Title",
     "excerpt": "One sentence summary shown on the homepage.",
     "slug": "your-post-slug",
     "date": "2026-08-20",
     "category": "Web",
     "tags": ["xss", "recon"]
   }
```
   (don't forget a comma after the previous entry's `}`)
   - `slug`: must match the file name exactly, without `.html`.
   - `date`: `YYYY-MM-DD`. Used for sorting, the year groups, and older/newer links.
   - `category`: one per post. Must match the category name exactly (capitals and spaces
     included), otherwise it shows up as a separate category.
   - `tags`: optional, any number. Shown on the post page, and they're searchable.
4. If you're adding images, put them next to the post in `posts/` (e.g. `<img src="my-image.png">`).

### Categories and default sorting

Categories are listed in `js/categories.json`:

```json
{
  "defaultSort": "newest",
  "categories": [
    { "name": "Active Directory", "sort": "newest" },
    { "name": "Linux", "sort": "newest" },
    { "name": "Vulnerability Research", "sort": "newest" },
    { "name": "Web", "sort": "newest" }
  ]
}
```

- **Create a category:** add a line to `categories`, e.g.
  `{ "name": "Cloud", "sort": "oldest" },` (comma after every line except the last).
  It appears in the sidebar right away, with 0 posts until you add one.
- **Add a post to it:** use the exact same name in the post's `"category"` in `js/posts.json`.
- **Default sort of a category:** the `"sort"` value. It's applied when someone clicks that
  category; visitors can still change it with the Sort menu.

  | value    | order                |
  |----------|----------------------|
  | `newest` | newest first         |
  | `oldest` | oldest first (good for step-by-step series) |
  | `az`     | title A → Z          |
  | `za`     | title Z → A          |

- **"All posts" sort:** `defaultSort` at the top. A category without `"sort"` uses it too.
- **Sidebar order:** categories appear in the order they're listed in this file. A category
  used in `posts.json` but missing here still shows up, at the end, sorted alphabetically.
- **Rename a category:** change the name here *and* in every post's `"category"` in `posts.json`.

### Changing the design (CSS / JS)

Pages load `css/style.css?v=20261218` and `js/*.js?v=20261218`. Browsers cache these files
for ~10 minutes, so after editing `css/style.css`, `js/render-index.js` or `js/post.js`,
change that number (e.g. to today's date) in every HTML file, otherwise visitors can get the
new HTML with the old CSS/JS and the page looks broken until their cache expires:

```bash
grep -rl '?v=20261218' --include='*.html' . | xargs sed -i 's/?v=20261218/?v=NEWDATE/g'
```

### 4. Submit your change

```bash
git checkout -b add-your-post-slug
git add .
git commit -m "Add post: Your Post Title"
git push origin add-your-post-slug
```
Then open a Pull Request on GitHub.

## Content guidelines

- Keep posts focused on offensive security, pentesting, CTFs, or related
  tooling/theory.
- No content facilitating illegal access to systems you don't own or lack
  authorization to test.
- Cite sources where relevant, and avoid pasting large chunks of text
  copied verbatim from elsewhere.
- Double-check your post renders correctly (headings, code blocks, images)
  before opening a PR.

## Questions / issues

Open a GitHub Issue on this repo.
