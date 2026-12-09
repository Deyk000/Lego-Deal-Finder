# BRICKWATCH — Premium Mobile LEGO Price Tracker


Standalone migration approved on 9 December 2026. STANDALONE.md records the Phase 1 boundary and continuation. The existing backend remains compatible and remains optional for the Android manual direct collection path. STANDALONE.md records the strict availability boundary and open device verification.

The approved five destinations adapt to available window space, including Fold cover and unfolded browsing. STANDALONE.md documents viewport verification and Android hardware acceptance requirements.

## 1. Project Vision

Act as a senior mobile product designer, software architect, full-stack engineer, data engineer and quality assurance engineer.

Build a complete, production-quality mobile application called Brickwatch for tracking LEGO prices across Bulgarian stores and marketplaces.

The application must allow users to:

- Discover LEGO sets they might be interested in purchasing.
- Browse every currently available, eligible LEGO set being sold in Bulgaria.
- Compare real prices across Bulgarian retailers.
- Automatically discover genuinely good deals.
- Save LEGO sets to a personal wishlist.
- Set target prices and receive mobile notifications when prices drop.
- View authentic historical price information.
- Identify LEGO sets by photographing their packaging, scanning barcodes or recognizing printed set numbers.
- Immediately compare prices or save a recognized set to the wishlist.

Start from scratch.

You have complete freedom to choose the technologies, frameworks, databases and infrastructure that best suit the project.

Build a genuine installable mobile application, prioritizing Android while supporting iOS through an appropriate architecture. Do not build a responsive website and present it as a mobile application.

### Project priorities

1. Accurate, trustworthy information.
2. Verified product availability.
3. Exceptional mobile UI and UX.
4. Reliable core functionality.
5. Automation and maintainability.
6. Performance, security and scalability.

A smaller collection of verified information is preferable to a larger collection containing inaccurate prices or unavailable products. However, comprehensive Bulgarian market coverage must remain a core project objective.

---

# PART I — DEVELOPMENT WORKFLOW AND SESSION RECOVERY

## 2. Persistent Project Documentation

Development will take place across multiple Codex sessions. Usage limits may interrupt development without warning.

The project must never rely on previous conversations or temporary assistant memory to preserve its requirements, decisions or progress.

Before substantial implementation, initialize Git and create the following files:

- `AGENTS.md` — permanent instructions for future coding agents.
- `PROJECT_SPEC.md` — complete project requirements.
- `TASKS.md` — numbered tasks, dependencies, statuses and acceptance criteria.
- `PROGRESS.md` — current implementation progress.
- `HANDOFF.md` — exact instructions for resuming development.
- `ARCHITECTURE.md` — technical architecture and technology choices.
- `DESIGN.md` — visual identity, design system and approved UX decisions.
- `DATA_SOURCES.md` — researched sources, integrations, coverage and limitations.
- `DECISIONS.md` — important decisions and their reasoning.
- `KNOWN_ISSUES.md` — unresolved bugs, blockers and limitations.
- `CHANGELOG.md` — meaningful changes.
- `README.md` — installation, setup and execution instructions.
- `.env.example` — required environment variables without secrets.
- `docs/screenshots/` — approved UI references and visual checkpoints.
- `docs/research/` — relevant research findings and supporting evidence.

Keep these documents accurate, concise and synchronized with the implementation.

Do not create unnecessary repetitive documentation.

## 3. Task Management

Divide the project into the development phases defined in this specification.

Break each phase into small, independently verifiable tasks with unique identifiers.

For example:

- T00.01 — Initialize repository.
- T01.01 — Investigate Pazaruvaj data access.
- T03.01 — Explore mobile navigation alternatives.

Each task must contain:

- Objective.
- Dependencies.
- Implementation requirements.
- Acceptance criteria.
- Current status.
- Relevant files.
- Tests performed.
- Remaining issues.

Use the statuses Not Started, In Progress, Blocked, Completed and Verified.

Never mark functionality as verified unless it has actually been tested.

## 4. Mandatory Checkpoint Protocol

Before starting a task:

1. Read the relevant documentation.
2. Inspect Git status and recent commits.
3. Identify existing functionality and dependencies.
4. Mark the task as in progress.
5. Record the intended implementation in HANDOFF.md.

During implementation:

- Save changes frequently.
- Update HANDOFF.md after meaningful subtasks.
- Maintain small, descriptive Git commits.
- Document decisions immediately.
- Record blockers as they arise.
- Preserve existing verified functionality.
- Avoid leaving numerous unrelated features partially implemented.

After completing a task:

1. Run relevant tests.
2. Verify acceptance criteria.
3. Fix discovered regressions.
4. Update TASKS.md and PROGRESS.md.
5. Update HANDOFF.md.
6. Update affected documentation.
7. Create a Git checkpoint.
8. Record the exact next task.

Do not wait until the end of a session to document progress.

Assume that any session could terminate unexpectedly.

## 5. Session Recovery

HANDOFF.md must always contain:

- Current development phase.
- Last verified task.
- Current task.
- Exact next action.
- Relevant source files.
- Important decisions.
- Uncommitted or partially implemented work.
- Known bugs and blockers.
- Passed and failed tests.
- Commands needed to run the application.
- Most recent stable Git checkpoint.
- External credentials or services still required.

A new Codex session must be able to resume development using only the repository and its documentation.

Do not restart completed work or unnecessarily rewrite existing implementations.

Do not store secrets in documentation or Git.

Do not assume local Git commits are automatically backed up remotely.

---

# PART II — RESEARCH, CATALOGUE AND DATA ACCURACY

## 6. Bulgarian Market Research

Conduct extensive research into Bulgarian retailers and marketplaces selling authentic LEGO products.

Pazaruvaj.bg is a mandatory target integration.

Independently identify additional relevant Bulgarian retailers, including large online stores, specialist toy retailers and LEGO-focused stores.

Investigate:

- Official APIs.
- Authorized product feeds.
- Affiliate integrations.
- Structured product data.
- Permitted automated data collection.
- Product coverage.
- Price information.
- Stock availability.
- Shipping costs.
- Update frequency.
- Access restrictions.
- Licensing and terms of service.

Do not assume a source offers an API or accessible feed without verifying it.

Document each source in DATA_SOURCES.md, including its integration method, available information, reliability, coverage and limitations.

Prefer official APIs, authorized feeds and structured data over fragile scraping.

Respect applicable access restrictions, rate limits and terms. Do not bypass anti-bot protections.

If legitimate automated access to Pazaruvaj or another source is unavailable, document the blocker and investigate authorized alternatives.

Never pretend an inaccessible integration works.

## 7. Data Accuracy — Non-Negotiable

Never fabricate:

- LEGO sets.
- Set numbers.
- Product names.
- Prices.
- Discounts.
- Retailers.
- Listings.
- Availability.
- Historical prices.
- Retirement status.
- Release dates.
- Shipping costs.
- Product specifications.

Use official LEGO information and reliable LEGO catalogues to verify product identity and lifecycle status.

Every displayed offer must correspond to a real retailer listing for the exact LEGO set.

Do not populate the production application with fake or placeholder products.

Synthetic fixtures may be used for isolated testing and clearly identified development previews only.

Unknown information must remain unknown.

## 8. Comprehensive Active LEGO Catalogue

Build a comprehensive catalogue containing all currently active LEGO sets that are genuinely available for purchase from Bulgarian retailers.

Do not manually curate a small selection of popular products and present it as a complete catalogue.

Automatically discover:

- New LEGO releases.
- Newly listed products.
- Newly available retailer offers.
- Restocked products.
- Catalogue changes.
- Retirement updates.

Use official LEGO set numbers as canonical identifiers, accounting for legitimate variants and bundles.

Exclude from the active catalogue:

- Retired LEGO sets, even if some retailers still have remaining stock.
- Products with no confirmed purchasable offers.
- Unreleased sets.
- Counterfeit products.
- Used and incomplete sets.
- Accessories incorrectly identified as full sets.
- Invalid or unverifiable products.

Maintain a broader internal product registry where necessary to support rediscovery, restock alerts and historical records.

Do not permanently delete a set simply because it temporarily goes out of stock.

If a set becomes unavailable:

- Remove it from active browsing, recommendations and deals.
- Preserve its historical data.
- Keep it visible to users who previously saved it to their wishlist, clearly marked unavailable.
- Automatically restore it to the active catalogue if it becomes eligible and available again.

Do not confuse temporary stock shortages with official retirement.

Handle uncertain lifecycle status explicitly rather than guessing.

For each set, collect verified information where available:

- Official product name.
- LEGO set number.
- Theme and subtheme.
- High-quality product images.
- Piece count.
- Recommended age.
- Release date.
- Lifecycle status.
- Recommended retail price.
- Current lowest confirmed in-stock price.
- Historical price observations.
- Lowest recorded price.
- Available retailers.
- Shipping information.
- Direct purchase links.
- Last verification time.

Measure coverage against trusted catalogues and supported retailers. Document known gaps.

Do not claim complete Bulgarian market coverage unless it can be substantiated.

## 9. Product Images and Visual Quality

High-quality LEGO product imagery is essential to the application.

Use legitimate, reliable and appropriately licensed product image sources, preferably official LEGO imagery or authorized product feeds.

Prioritize clean, high-resolution images of assembled LEGO sets on neutral or transparent backgrounds.

Where available, provide:

- Primary assembled-product image.
- Alternative product angles.
- Official packaging image.
- Additional detail images on the product page.

Verify that every image corresponds to the exact LEGO set number.

Never use:

- AI-generated representations of actual LEGO products.
- Images of a similar but different LEGO set.
- Incorrect product variants.
- Low-resolution thumbnails when better authorized images are available.
- Stretched, distorted or poorly cropped images.
- Watermarked promotional imagery when suitable alternatives exist.
- Random retailer banners.

Maintain consistent image presentation throughout the application.

Preserve original product proportions and avoid cropping important parts of LEGO models.

Use image caching, appropriate compression and resolution variants to maintain performance.

When an image is unavailable, use an honest neutral fallback instead of inventing a product image.

Product photography should be the main visual attraction of the interface.

## 10. Strict Stock Availability Verification

This is one of the most important requirements in the entire project.

A price is only actionable if the corresponding product can genuinely be purchased.

The previous application displayed attractive prices for products that were actually out of stock. This must not happen.

Do not trust price-comparison aggregators as the sole source of stock availability.

Whenever legitimate access permits, verify offers against the actual retailer product page or an authoritative retailer-provided inventory feed.

For each offer, verify:

- Exact LEGO set identity.
- Correct product condition.
- Current advertised price.
- Stock availability.
- Whether online ordering is possible.
- Whether delivery to the Bulgarian market is supported.
- Whether the listing remains active.
- Whether the price requires a membership, coupon or other condition.

Maintain explicit availability states:

- Confirmed in stock.
- Out of stock.
- Preorder.
- Backorder.
- Discontinued.
- Unknown.
- Stale or unverified.

Only fresh, confirmed in-stock offers may qualify for:

- Current lowest-price calculations.
- Active retailer comparisons.
- Home recommendations.
- Deal rankings.
- Target-price notifications.
- Price-drop notifications.
- Recorded-low notifications.

An accessible product page or visible price does not prove availability.

An add-to-cart button alone is not sufficient evidence when other page information contradicts it.

Recognize Bulgarian availability terminology, including:

- В наличност
- Налично
- Изчерпан
- Няма наличност
- Очаквана доставка
- Предварителна поръчка
- По заявка

Interpret terminology according to retailer-specific semantics and actual purchasing conditions. Do not rely solely on generic keyword matching.

When Pazaruvaj and a retailer disagree, prioritize fresh, authoritative retailer information.

If the actual retailer listing cannot be verified through a trustworthy permitted source, do not classify the offer as confirmed in stock.

Configure source-specific freshness limits based on reliability and update frequency.

When verification fails or information becomes stale, exclude the affected offer from active purchasing recommendations until verification succeeds again.

Do not overwrite historical prices simply because a product becomes unavailable.

Reverify potentially qualifying offers before sending price notifications. Where practical, perform an additional freshness check before opening a retailer offer without delaying normal navigation unnecessarily.

If the cheapest listing becomes unavailable, automatically promote the next cheapest confirmed in-stock offer.

Record the exact evidence and time of the most recent stock verification.

Never imply that stock is guaranteed in real time. Clearly communicate the last successful verification.

## 11. Automated Price Tracking

Implement reliable backend services that automatically monitor supported retailers.

Price collection must continue independently of whether the mobile application is open.

Support:

- Current lowest verified price.
- Retailer price comparisons.
- Historical prices.
- Historical median and average prices.
- Lowest recorded price.
- Price changes.
- Shipping-aware comparisons.
- Stock changes.
- Direct retailer purchase links.

Use EUR as the primary currency for the Bulgarian market, with appropriate handling of historical BGN data.

Distinguish between product price, shipping cost, total delivered price and conditional discounts.

Avoid comparing incompatible prices without explaining the difference.

Deduplicate offers syndicated through Pazaruvaj and direct retailer integrations.

Historical prices must originate from actual observations or explicitly identified, trustworthy historical sources.

Never generate fictional price history.

Do not claim an all-time low when tracking has only existed for a short period.

Use wording such as Lowest recorded price when appropriate.

---

# PART III — CORE APPLICATION FEATURES

## 12. Home — Personalized Discovery

The first page of the application should provide a useful discovery experience instead of immediately displaying the entire catalogue.

Home should help users find LEGO sets they might genuinely want to purchase.

Potential sections include:

- Suggested for you.
- Best deals right now.
- Newly released sets.
- Recently reduced prices.
- Popular sets, when supported by real popularity signals.
- Recommendations based on preferred themes and saved sets.

Do not display all sections simultaneously simply because they exist.

Keep the home screen focused. Select a small number of useful sections based on the user's context.

For new users without preference history, use a transparent combination of verified deals, newly released products and a diverse selection of LEGO themes.

Do not fabricate personalization or popularity.

As users interact with the application, improve recommendations using relevant signals such as:

- Wishlist items.
- Preferred themes.
- Viewed products.
- Price preferences.
- Recently searched sets.

Avoid intrusive tracking and unnecessary collection of personal information.

Every recommended product must have at least one fresh, verified in-stock offer.

Home should feel curated, visually attractive and useful rather than like a generic store landing page.

Use high-quality LEGO imagery, compact headings and thoughtfully selected products.

Avoid giant promotional banners, oversized marketing text and redundant introductory explanations.

## 13. Browse — Complete LEGO Catalogue

Create a dedicated Browse destination containing the complete active catalogue.

Users should be able to:

- Search by official name.
- Search by LEGO set number.
- Search using partial names.
- Browse themes and subthemes.
- Filter by price range.
- Filter by discount.
- Filter by age or piece count.
- Sort by price.
- Sort by newest releases.
- Sort by savings and other useful criteria.

Provide fast, responsive search and convenient filter controls.

Use a refined product grid or another carefully designed browsing layout.

The catalogue should prioritize product imagery, name and current lowest verified price.

Avoid unnecessary metadata on product cards.

The user must be able to discover and search the complete catalogue, not only products selected by the recommendation system.

## 14. Deals — Automatic Deal Discovery

Create a dedicated Deals destination containing genuinely attractive, currently purchasable LEGO offers.

Do not simply reproduce retailer-advertised discounts.

Evaluate deals using:

- Official recommended retail price.
- Historical median price.
- Historical average price.
- Historical lowest recorded price.
- Current competing retailer prices.
- Actual savings.
- Shipping costs.
- Stock availability.
- Source reliability.
- Data freshness.

Implement a transparent, documented deal-scoring algorithm.

Distinguish ordinary discounts from genuinely exceptional deals.

When sufficient evidence exists, identify:

- Good deals.
- Exceptional deals.
- New recorded price lows.

Handle insufficient historical information honestly.

Exclude out-of-stock, stale, expired and unverifiable offers immediately when their status changes.

The Deals destination must automatically update as new offers become available.

Users should be able to filter and sort deals according to useful purchasing criteria.

Make the reason an offer qualifies accessible without cluttering product cards.

## 15. Wishlist — Personal Price Tracking

Create a dedicated Wishlist destination.

Do not hide the wishlist inside a profile, settings screen or general-purpose tracking menu.

Allow users to save any eligible LEGO set with a single tap.

For every saved set, users should be able to:

- View its current lowest confirmed in-stock price.
- Set or modify a custom target price.
- Track historical price movement.
- See the difference between the current and target price.
- Enable or disable price alerts.
- Configure a minimum discount.
- Receive notifications for meaningful price drops.
- Receive notifications when the target price is reached.
- Receive notifications when a new recorded low is reached.
- Optionally receive restock notifications.

Wishlist information and preferences must persist across sessions.

Support secure account functionality and synchronization where appropriate.

Browsing and comparing prices should not require unnecessary registration.

If a saved product becomes unavailable or retired, preserve it in the wishlist with an accurate status rather than silently deleting it.

Do not display unavailable prices as actionable offers.

The wishlist should be designed specifically for monitoring prices rather than simply reusing the catalogue's product grid.

Consider compact horizontal product rows with prominent pricing and target information.

Provide quick target-price editing through an appropriate native interaction.

Design a compact and elegant empty state.

## 16. Mobile Push Notifications

Implement genuine mobile push notifications.

Notifications must be generated by backend processing and function while the application is closed.

Before sending an alert:

1. Confirm the product identity.
2. Confirm the current price.
3. Confirm the offer is fresh.
4. Confirm the product is in stock.
5. Confirm the user's alert condition is satisfied.
6. Check whether an equivalent notification has already been sent.

Notifications should contain relevant information such as:

- LEGO set name.
- Previous verified price.
- New price.
- Savings.
- Retailer.
- Reason the notification was triggered.

Tapping a notification should open the relevant product or offer.

Prevent duplicate alerts, excessive notifications and repeated notifications for unchanged conditions.

Never send a price-drop notification for a product that cannot currently be purchased.

Implement appropriate notification preferences, permission management and delivery logging.

Do not claim notification functionality is complete until actual device delivery has been verified.

## 17. Camera and LEGO Recognition

The scanner is a primary feature, not a secondary settings action.

Provide immediate access through the central item in the bottom navigation bar.

Users should be able to:

- Photograph a LEGO box.
- Scan a product barcode.
- Scan a printed LEGO set number.
- Select an existing photograph from their gallery.
- Identify a LEGO set from packaging or visual appearance where feasible.
- Enter a set number manually.
- Compare online prices for the recognized set.
- Save the set directly to their wishlist.

Use appropriate combinations of barcode scanning, OCR, image recognition and catalogue matching.

Prefer deterministic identifiers such as verified barcodes and official set numbers whenever possible.

Use visual recognition as an enhancement rather than a replacement for reliable matching.

If identification is uncertain, show likely verified catalogue matches and allow the user to confirm the correct product.

Never invent a set or silently save an uncertain match.

The intended workflow is:

Open scanner → Identify set → Confirm match → Compare prices or save.

Consider an in-store comparison feature that allows users to scan or enter the physical store price and immediately compare it with verified online offers.

If the identified product is retired or unavailable, accurately explain its status rather than inventing a purchasing opportunity.

Handle camera permissions, poor lighting, blurry images and failed recognition gracefully.

Prefer on-device processing when appropriate to reduce privacy risks, latency and unnecessary infrastructure costs.

---

# PART IV — EXCEPTIONAL MOBILE UI AND UX

## 18. Design Philosophy

The application must feel like a carefully designed, premium native mobile application.

The previous implementation looked like a generic responsive website, with oversized headings, large navigation backgrounds, unnecessary text, poor component placement, excessive containers and overlapping elements.

Do not repeat these mistakes.

The application should be:

- Minimalist but not empty.
- Compact but not cramped.
- Information-rich but not cluttered.
- Premium without excessive decoration.
- Visually distinctive without being distracting.
- Focused on LEGO products and purchasing decisions.
- Intuitive without requiring tutorials.

Prioritize visual hierarchy, typography, spacing, composition and thoughtful interaction design.

Do not mistake adding rounded cards, coloured badges and oversized text for good design.

## 19. Mandatory Navigation Structure

Use five primary bottom navigation items in this order:

Home | Browse | Scan | Deals | Wishlist

### Home

Personalized recommendations, new releases and selected verified deals.

### Browse

Complete LEGO catalogue, search, filters and sorting.

### Scan

A centrally positioned, immediately accessible camera action.

### Deals

Dedicated collection of verified, currently available deals.

### Wishlist

Saved LEGO sets, target prices, price history and personal notifications.

Notifications and settings should remain accessible through compact secondary actions.

Do not add a dedicated Profile or Settings tab unless the user explicitly requests one.

### Bottom navigation design

The bottom navigation must feel refined and native.

Use:

- Recognizable, consistent icons.
- Short labels.
- Comfortable touch targets.
- Subtle active states.
- Appropriate safe-area handling.
- A visually distinct central scanner action.

The scanner may be slightly emphasized through a compact central button, but it must not dominate the interface.

Treat scanning as an immediate action that opens a dedicated camera experience, not a largely empty intermediate page.

Closing the scanner should return the user to the previous destination and preserve its state.

Avoid:

- Huge active-tab backgrounds.
- Oversized pill-shaped selections.
- Excessively tall navigation bars.
- Large floating buttons that obscure content.
- Unnecessary animation.
- Repeating the same navigation controls elsewhere.

Preserve independent scroll positions and relevant filters when users switch destinations.

Explore different visual treatments of this navigation before finalizing its appearance.

Do not automatically reuse the previous navigation styling.

## 20. Design Before Full Implementation

Before implementing all application screens:

1. Define the main user journeys.
2. Establish the information hierarchy.
3. Explore at least three meaningfully different visual directions.
4. Explore alternative treatments of the five-item navigation.
5. Create representative Home, Browse, Product Details and Wishlist designs.
6. Evaluate information density, readability and usability.
7. Select the strongest design direction.
8. Establish the design system.
9. Implement representative working screens.
10. Run the application and capture actual mobile screenshots.

Design alternatives must differ meaningfully in composition, typography and visual identity, not merely colours.

Establish an early user review checkpoint.

Save all relevant design references in the repository so the work survives session interruptions.

Do not describe a provisional design as user-approved.

Continue independent backend tasks if visual approval is pending, but do not unnecessarily expand an unapproved design across the entire application.

## 21. Home Screen Design

Home should look curated and editorial without becoming a promotional website.

Use:

- A compact application header.
- Search access.
- Carefully selected discovery sections.
- Attractive LEGO photography.
- Clear pricing.
- Compact navigation into additional products.

The user should see actual LEGO products almost immediately.

Avoid giant logos, welcome messages, promotional hero cards and paragraphs explaining the application.

Do not repeat the same products across numerous sections unnecessarily.

Use horizontal collections or compact grids only when they genuinely improve browsing.

## 22. Product Card Design

Create refined, consistent product cards that prioritize:

1. High-quality product imagery.
2. Product name.
3. Current lowest verified price.
4. Meaningful discount information.
5. Wishlist action.

The set number and theme may appear in a secondary hierarchy when useful.

Avoid displaying every available specification on the card.

Do not surround every element with borders or individual containers.

Use restrained visual styling that complements LEGO's colourful products.

Keep card layouts robust when names are long or translated.

Do not crop important parts of product images.

Never display a stale or unavailable price as the current best offer.

## 23. Product Details

Design an excellent product details screen containing:

- High-quality product image gallery.
- Official product name.
- Set number.
- Current lowest confirmed in-stock price.
- Wishlist and target-price actions.
- Verified retailer comparisons.
- Historical price chart.
- Shipping information.
- Stock status.
- Direct retailer links.
- Last successful verification information.

The current price and retailer offers are the primary purchasing information.

Do not bury them beneath long descriptions or technical specifications.

Retailer offers should be easy to scan and compare, showing relevant information such as:

- Retailer name.
- Product price.
- Shipping cost where known.
- Total delivered price where calculable.
- Verified availability.
- Purchase action.

Sort eligible offers using a clearly defined comparison basis.

Use progressive disclosure for secondary product specifications and detailed data-source information.

Provide historical chart ranges appropriate to the actual data available.

Never fill missing history with fabricated observations.

## 24. Scanner Design

Create a polished camera-first experience.

Avoid generic oversized dialogs that simply ask the user to take a photo.

Use a dedicated scanning interface with:

- Live camera preview.
- Appropriate framing guidance.
- Barcode and set-number recognition.
- Flashlight control where supported.
- Gallery access.
- Manual entry fallback.
- Clear close or back action.

Keep instructions minimal and contextual.

Once a set is identified, present a clean confirmation experience containing its image, name, set number and verified price information.

Provide direct actions to compare prices or add the product to the wishlist.

## 25. Visual Design System

Establish a coherent design system covering:

- Typography.
- Font hierarchy.
- Spacing.
- Colours.
- Surface treatments.
- Borders.
- Corner radii.
- Iconography.
- Buttons.
- Product cards.
- Navigation.
- Bottom sheets.
- Charts.
- Form inputs.
- Loading states.
- Empty states.
- Error states.
- Motion.
- Light and dark themes.

Use a restrained neutral colour palette with a distinctive accent colour.

Do not automatically reuse the previous green colour scheme.

Allow LEGO product imagery to provide much of the interface's visual colour.

Create a recognizable visual identity through excellent typography and composition rather than decorative excess.

Support English and Bulgarian localization.

Account for longer translated strings and accessibility requirements.

## 26. Explicit Design Anti-Patterns

Avoid:

- Oversized marketing headlines.
- Giant branding headers.
- Large promotional hero sections.
- Unnecessary subtitles.
- Repeated section headings.
- Cards inside cards.
- Excessive rounded rectangles.
- Excessive accent colours.
- Unnecessary badges.
- Decorative gradients.
- Heavy shadows.
- Repeated borders.
- Oversized navigation selections.
- Website-style footers.
- Permanent country labels.
- Large unused areas.
- Redundant search interfaces.
- Oversized buttons.
- Generic dashboards.
- Unnecessary onboarding.
- Features or sections added merely to fill space.

Every visible element must serve a clear purpose.

If an element can be removed without harming usability, consider removing it.

## 27. Mobile Quality and Visual Verification

Test the application at realistic mobile resolutions, including narrow phones.

Pay particular attention to:

- One-handed usability.
- Touch targets of approximately 44–48 logical pixels where appropriate.
- Keyboard behaviour.
- Safe areas.
- Gestures.
- Back navigation.
- Scroll behaviour.
- Bottom sheets.
- Long product names.
- Accessibility.
- Colour contrast.
- Dynamic text sizing.
- Loading and offline states.

After significant frontend changes:

1. Run the actual application.
2. Capture screenshots.
3. Visually inspect the screenshots.
4. Identify layout, spacing and hierarchy problems.
5. Test interactions.
6. Fix discovered problems.
7. Repeat verification.

Do not consider the UI complete simply because the code compiles.

Verify that text, buttons, images and navigation never overlap or become inaccessible.

Test English and Bulgarian interfaces, light and dark themes and different screen sizes.

## 28. Preserve Approved Designs

Once the user approves a visual design:

- Create a dedicated Git commit.
- Save representative screenshots.
- Record the design system in DESIGN.md.
- Add permanent visual constraints to AGENTS.md.
- Add visual regression tests where practical.

Future development sessions must preserve the approved design.

Backend changes, retailer integrations and new features must not silently redesign established components.

If changes are necessary, document their justification and maintain visual consistency.

---

# PART V — TECHNICAL REQUIREMENTS

## 29. Architecture and Technology

Research and select the most suitable technology stack based on:

- Native mobile experience.
- Camera and barcode support.
- Push notifications.
- Performance.
- Maintainability.
- Infrastructure costs.
- Deployment complexity.
- Long-term reliability.

Avoid unnecessary architectural complexity and dependencies.

Document major decisions and trade-offs.

Build a modular architecture that supports future expansion.

## 30. Backend and Automation

Implement reliable backend services for:

- Automated product discovery.
- Catalogue synchronization.
- Lifecycle verification.
- Scheduled price collection.
- Stock verification.
- Product matching.
- Offer deduplication.
- Historical price storage.
- Deal calculation.
- Recommendation generation.
- Notification processing.
- User preferences.
- Wishlist persistence.
- Authentication.
- Caching.
- Error handling.
- Automated retries.
- Source health monitoring.
- Data quality checks.

Implement retailer integrations as independent adapters so new sources can be added without modifying the entire system.

Use appropriate schedules, concurrency limits and retry mechanisms.

Failed integrations must not interrupt the entire application.

Distinguish temporary source outages from genuinely unavailable products.

Do not require the mobile application to be running for background processing.

## 31. Database and Data Integrity

Design a database that properly separates:

- Canonical LEGO sets.
- Product metadata.
- Product images.
- Lifecycle records.
- Retailers.
- Retailer listings.
- Verified offers.
- Historical price observations.
- Stock verification records.
- Users.
- Wishlists.
- Price targets.
- Notification preferences.
- Notification events.
- Data-source health.
- Synchronization jobs.

Maintain appropriate constraints, indexes, relationships and data provenance.

Use repeatable database migrations.

Prevent duplicate and inconsistent records.

## 32. Performance, Security and Privacy

Ensure:

- Fast application startup.
- Efficient data loading.
- Responsive search.
- Optimized product images.
- Pagination or lazy loading.
- Secure API endpoints.
- Secure authentication.
- Appropriate rate limiting.
- Secure credential storage.
- GDPR-conscious privacy practices.
- Offline access to previously loaded information.
- Honest cached-data indicators.

Never expose sensitive credentials in client-side code.

Do not display offline or cached information as freshly verified.

Document external accounts, infrastructure requirements, credentials and expected recurring costs.

Do not purchase services or deploy externally without appropriate authorization.

---

# PART VI — DEVELOPMENT ROADMAP

Follow these phases in order unless a documented dependency requires otherwise.

Break every phase into smaller task IDs in TASKS.md.

## PHASE 00 — Initialization and Continuity

Tasks:

- Initialize Git.
- Create persistent documentation.
- Establish task hierarchy.
- Establish checkpoint protocol.
- Define acceptance criteria.
- Inspect available development tools.

Exit criteria: Future sessions can understand and resume the project independently.

## PHASE 01 — Research and Feasibility

Tasks:

- Research Bulgarian retailers.
- Investigate Pazaruvaj thoroughly.
- Identify reliable LEGO catalogue sources.
- Investigate lifecycle verification.
- Investigate authorized image sources.
- Research stock verification methods.
- Evaluate camera recognition options.
- Evaluate technology stack alternatives.
- Verify real product and price retrievals.

Exit criteria: Evidence-based research, verified source feasibility and documented limitations.

## PHASE 02 — Architecture and Foundation

Tasks:

- Select technology stack.
- Establish project structure.
- Scaffold mobile application and backend.
- Configure database.
- Establish migrations.
- Configure automated testing.
- Configure environment variables.
- Establish reproducible execution commands.

Exit criteria: A functioning technical foundation exists.

## PHASE 03 — Mobile UI and UX Foundation

Tasks:

- Define user journeys.
- Explore three visual directions.
- Design the five-item bottom navigation.
- Design Home, Browse, Deals, Wishlist and Scanner.
- Design Product Details.
- Establish typography, spacing and colour system.
- Implement representative working screens.
- Capture actual mobile screenshots.
- Establish the user review checkpoint.

Exit criteria: A coherent, visually polished design foundation exists with documented design references.

## PHASE 04 — LEGO Catalogue and Product Imagery

Tasks:

- Implement canonical product model.
- Integrate verified LEGO catalogue sources.
- Import eligible active sets.
- Verify product metadata.
- Integrate legitimate high-quality image sources.
- Implement image matching and caching.
- Implement lifecycle verification.
- Implement automatic new-product discovery.
- Measure catalogue coverage.

Exit criteria: A reliable, automatically maintained product catalogue exists with accurate imagery and metadata.

## PHASE 05 — Retailer Integrations and Stock Verification

Tasks:

- Implement retailer adapter architecture.
- Integrate Pazaruvaj where legitimate access permits.
- Integrate additional Bulgarian retailers.
- Implement exact set-number matching.
- Deduplicate syndicated offers.
- Implement direct retailer stock verification.
- Handle conflicting stock information.
- Detect expired and unavailable listings.
- Implement source-specific freshness policies.
- Test actual retailer offers.

Exit criteria: Real prices and reliable availability information are collected from verified sources.

## PHASE 06 — Price Tracking and Historical Data

Tasks:

- Implement scheduled price collection.
- Store historical observations.
- Implement historical calculations.
- Implement cheapest in-stock offer selection.
- Implement shipping-aware comparison.
- Implement automatic stale-offer exclusion.
- Test stock transitions.
- Test source failure and retry behaviour.

Exit criteria: Price tracking operates automatically and unavailable offers cannot become the displayed cheapest price.

## PHASE 07 — Browse and Product Details

Tasks:

- Connect approved UI to real data.
- Implement complete active catalogue browsing.
- Implement search, filters and sorting.
- Implement product image galleries.
- Implement product details.
- Implement retailer comparisons.
- Implement historical charts.
- Implement purchase links.
- Verify actual mobile layouts.

Exit criteria: Users can discover real LEGO products and confidently compare purchasable offers.

## PHASE 08 — Deals and Home Recommendations

Tasks:

- Implement verified reference-price selection.
- Implement deal-scoring algorithm.
- Implement deal ranking.
- Implement automatic deal expiration.
- Implement the Deals destination.
- Implement Home recommendations.
- Implement new-release discovery.
- Implement preference-based suggestions.
- Ensure all recommendations have confirmed in-stock offers.

Exit criteria: Home and Deals provide useful, trustworthy discovery experiences using real data.

## PHASE 09 — Wishlist

Tasks:

- Implement wishlist persistence.
- Implement save and remove actions.
- Implement target prices.
- Implement price movement information.
- Implement unavailable-product handling.
- Implement notification preferences.
- Implement synchronization where appropriate.
- Implement the Wishlist destination.

Exit criteria: Users can reliably save products and monitor prices across sessions.

## PHASE 10 — Push Notifications

Tasks:

- Configure notification infrastructure.
- Implement device registration.
- Implement alert evaluation.
- Implement mandatory pre-notification stock verification.
- Implement target-price alerts.
- Implement price-drop alerts.
- Implement recorded-low alerts.
- Implement optional restock alerts.
- Implement deduplication.
- Implement deep links.
- Test actual device delivery.

Exit criteria: Real push notifications work while the application is closed and are based exclusively on valid offers.

## PHASE 11 — Camera and Product Recognition

Tasks:

- Implement central scanner navigation action.
- Implement camera access.
- Implement barcode recognition.
- Implement set-number OCR.
- Implement gallery uploads.
- Implement verified catalogue matching.
- Implement visual recognition where feasible.
- Implement match confirmation.
- Implement manual fallback.
- Implement price comparison.
- Implement direct wishlist saving.
- Test with real LEGO packaging.

Exit criteria: Users can reliably identify physical LEGO products and compare prices or save them.

## PHASE 12 — Settings, Localization and Reliability

Tasks:

- Implement settings.
- Implement English and Bulgarian localization.
- Implement privacy controls.
- Implement notification management.
- Implement account functionality where appropriate.
- Implement offline handling.
- Refine light and dark themes.
- Test permissions and error states.

Exit criteria: The application handles common real-world usage and failure scenarios gracefully.

## PHASE 13 — Comprehensive Quality Assurance

Tasks:

- Audit catalogue coverage.
- Verify retired-set exclusion.
- Audit product image accuracy.
- Compare sampled prices against actual retailer listings.
- Test unavailable and misleading offers.
- Verify stale-price exclusion.
- Test stock-status contradictions.
- Verify automatic product discovery.
- Test recommendation quality.
- Test wishlist persistence.
- Verify push notifications.
- Test camera recognition.
- Perform mobile usability testing.
- Perform visual regression testing.
- Audit security and privacy.
- Optimize performance.
- Resolve critical bugs.

Exit criteria: Core workflows are independently verified, critical bugs are resolved and remaining limitations are accurately documented.

## PHASE 14 — Deployment and Release

Tasks:

- Configure production environment.
- Configure scheduled backend jobs.
- Configure monitoring.
- Configure backups and recovery.
- Prepare Android application build.
- Prepare iOS build where supported.
- Document required credentials.
- Document installation.
- Verify production setup.
- Create final stable Git checkpoint.

Exit criteria: The application can be installed, operated and maintained through documented instructions.

Do not claim successful deployment or store readiness if external requirements remain unresolved.

---

# PART VII — FINAL ACCEPTANCE CRITERIA

## 33. Project Completion Requirements

The project should only be considered complete when:

- A genuine installable mobile application exists.
- Home provides useful suggested products.
- Browse contains a comprehensive verified active catalogue.
- New eligible LEGO products are automatically discovered.
- High-quality product imagery matches exact set identities.
- Retired sets are excluded from active browsing.
- Unavailable products are excluded from active purchasing recommendations.
- Pazaruvaj is successfully integrated through legitimate access or remains an explicitly reported blocker.
- Additional Bulgarian retailers are integrated.
- Prices correspond to real retailer listings.
- Confirmed stock availability is required for actionable offers.
- The cheapest displayed offer can genuinely be purchased according to the latest verification.
- Closed, expired, stale and unavailable listings cannot qualify as deals.
- Historical prices are authentic.
- Deal rankings are evidence-based.
- A dedicated wishlist functions correctly.
- Users can configure target prices.
- Real mobile push notifications work.
- Camera recognition works with real LEGO products.
- The scanner is immediately accessible from the bottom navigation.
- Navigation is organized into Home, Browse, Scan, Deals and Wishlist.
- The UI is polished, uncluttered and visually consistent.
- No text, buttons or other elements overlap.
- Background collection functions independently of the mobile application.
- The application handles loading, empty, offline and error states.
- Critical workflows are tested.
- Documentation accurately reflects the implementation.
- Project progress survives interrupted sessions.

A blocked requirement is not a completed requirement.

Clearly distinguish implemented, verified and blocked functionality.

## 34. Permanent Agent Instructions

Record in AGENTS.md that every future agent must:

- Read project documentation before making changes.
- Resume from the documented project state.
- Follow the task-based workflow.
- Preserve verified functionality.
- Maintain Git checkpoints.
- Keep HANDOFF.md current.
- Never fabricate production information.
- Never treat unknown availability as confirmed stock.
- Preserve the approved design system.
- Avoid unnecessary dependencies.
- Avoid unrelated feature expansion.
- Avoid redesigning approved UI components without authorization.
- Run relevant tests before marking tasks complete.

If documentation conflicts with the actual code, investigate and reconcile the discrepancy.

Do not silently remove requested functionality because it is difficult.

If a feature is blocked, document the blocker, investigate legitimate alternatives and continue independent tasks where possible.

## 35. Final Directive

Treat Brickwatch as a genuine long-term commercial-quality software project.

Do not prioritize the appearance of progress over actual progress.

Do not build an attractive interface containing unreliable data.

Do not present unavailable products as purchasable deals.

Do not build an excellent backend attached to a generic, cluttered interface.

Do not depend on previous conversations to understand the project.

Be proactive, think critically and make well-reasoned technical and design decisions.

Quality is more important than development speed.

The ultimate goal is to create the most reliable, convenient and visually refined LEGO price-tracking application for the Bulgarian market.

Begin with PHASE 00.

Create the project documentation, task structure and recovery protocol before substantial implementation.

Proceed through the development roadmap using small, independently verified tasks, continuously saving progress so that future sessions can resume without losing essential context.
