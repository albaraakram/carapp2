# Bazara’a | Toyota Genuine Parts

Arabic-first showroom for a management demonstration in Yemen. Switch to English from the header. Choose a Toyota, explore nine assemblies, inspect a part and complete a simulated order.

## Windows: one-click start

Install [Node.js 24 LTS](https://nodejs.org/en/download) once, then double-click `Start.bat` in the extracted project folder. The launcher checks Node.js and npm, installs missing or invalid dependencies with `npm ci`, starts Vite on the local computer, and opens the default browser. Keep the console window open while using the application. The first dependency installation needs internet access. If a Vite server for this project is already running, use its displayed URL or stop it before launching again.

على Windows، ثبّت Node.js 24 LTS مرة واحدة ثم اضغط مرتين على `Start.bat` لتشغيل النموذج. لا تغلق نافذة التشغيل أثناء استخدام التطبيق.

## Run locally

Install Node.js 24 LTS and npm. Open a terminal in this folder.

```sh
npm ci
npm run dev
```

Open the URL printed by Vite, usually http://localhost:5173/. The first install needs an internet connection. The private demo folder includes local photo sequences. A fresh Git checkout uses Toyota Yemen’s online photos and falls back to each local vehicle image if the sequence is unavailable. Supplier links require internet access.

For a presentation, run `npm run build` followed by `npm run preview`. Open the printed preview URL, usually http://localhost:4173/. Use a current browser. Keep the terminal open and press Ctrl+C to stop the server.

## Architecture

The application uses HTML, CSS, JavaScript, JSON and Vite. A single page shell holds navigation, main content, footer and status feedback. The browser handles routing through URL fragments. The explorer module and the chosen vehicle’s photo sequence load on demand.

| File | Responsibility |
| --- | --- |
| `index.html` | Page shell, Arabic and RTL defaults |
| `app.js` | Routes, templates, filters, cart, demo checkout and the product panel |
| `viewer.js` | Photo loading, rotation, zoom, pan, hotspots and cleanup |
| `style.css` | Shared fonts, theme, layout and responsive rules |
| `explorer.css` | Studio, hotspots, controls, assembly panel and part preview |
| `translations.js` | Arabic and English interface text |
| `vehicles.json` | Vehicle names, configurations, sources and photo credits |
| `parts.json` | Product names, OEM codes, prices, fitment and photos |
| `assemblies.json` | Shared assembly keys and icons |
| `public/cars/` | Toyota Yemen vehicle images |
| `public/parts/` | Supplier photographs, named by OEM code |
| `views.json` | Per-vehicle image paths, frame counts, angle presets and hotspot coordinates |
| `spins/` | Optional private dealer photo sets, excluded from Git |
| `public/showroom.webp` and `public/logo.webp` | Showroom background and Toyota mark |
| `package.json` and `package-lock.json` | Commands, dependencies and exact versions |

Routes include `#home`, `#vehicles`, `#explore/land`, `#catalog`, `#catalog/brakes`, `#product/0415231090`, `#cart`, `#checkout` and `#confirmation`. Refreshing clears the in-memory cart, filters, order and language selection. Checkout validates the form and generates a local order number. Customer details stay in the form until navigation.

## Design and translations

Edit the variables at the top of `style.css`. Primary actions and active selections use `--red`. Text uses `--ink`, pale surfaces use `--paper`, and separators use `--line`. Set `--font` to change the font family. The imports supply IBM Plex Sans Arabic in weights 400, 500, 600 and 700. Check Arabic and Latin glyphs at 390, 1024 and 1440 pixels.

The language switch sets the document's `lang` and `dir`. CSS logical properties handle alignment. Add labels to `translations.js` as Arabic and English pairs. Use `t('key')` for labels and `nameOf(item)` for vehicle and part names.

## Add a vehicle

1. Copy a record in `vehicles.json` and choose a unique lowercase ID such as `corolla`.
2. Enter both names, year, trim, engine, fuel, power, drive, seats, gears and transmission. Check that the specifications refer to one configuration. Set `yearConfirmed` only when the source identifies the model year.
3. Record the official page and photo URL. Save a transparent WebP as `public/cars/corolla.webp`.
4. Add `corolla` to `views.json` following the photo sequence instructions below. Open `#explore/corolla` to check it.
5. Add verified model-year entries under the new key in `parts.json`. The selection page and model filter read the vehicle list automatically.

The home selector uses five columns on desktop. For a larger lineup, adjust `.car-list` in the stylesheet and check mobile scrolling.

## Cart and currency

After adding a part, use the quantity controls to change its count and see its subtotal. Reducing the quantity to zero removes the part. The header currency selector applies to every page until reload. Prices and order totals use SAR internally, with fixed conversion rates in `app.js`. USD and SAR display two decimals. YER displays whole numbers.

## Add or update a part

Existing entries default to genuine (OEM). To add an aftermarket product, set `"quality": "aftermarket"` on its record in `parts.json`. The catalog combines the quality choice with search, model and category filters.

Copy a record in `parts.json`. Keep the OEM code as a string to preserve leading zeros. Enter the bilingual name, assembly key, VAT-inclusive Saudi price as a number, source URL and access date. Save the supplier photograph in `public/parts/` and update the image path. Use `null` for an unavailable price. The page will show a price request and the cart will withhold a numeric total.

The `fitment` object maps vehicle IDs to listed years and variants, for example `"prado": ["2010 - 2020"]`. Keep the source's variant qualifiers. Use an empty object for unknown fitment. The model filter matches families across listed years. The explorer shows family matches for the assembly. When there are none, it labels the category as examples for other models. The featured products are selected by OEM code in `home()`.

## How the explorer works

The explorer is a photographic turntable. Each view is a Toyota Yemen image. There is no underlying mesh or hidden mechanical geometry. Ground shadows and lighting come primarily from the original imagery. Drag horizontally, use the arrows or select a preset angle. At higher zoom, drag to pan and pinch to zoom on touch devices. Reset restores the reference angle. The assembly list works at every angle. Pins appear on the reference angle at normal zoom to keep them aligned with the correct vehicle features.

The four initial pins show common areas. Choosing any of the nine categories brings up its own position and product list. Positions identify general areas for browsing. An internal component’s precise location cannot be inferred from the photo. The panel uses genuine product photos, including discs, filters, sensors and kits. Enlarge a photo with its expand button. The panel shows individual catalog items, which may be components of a larger assembly.

The same key connects every layer. For example, `brakes` appears in `assemblies.json`, in each vehicle’s `pins` in `views.json`, in the label dictionary, and on each linked product as `"assembly": "brakes"`. The product link opens the existing catalog detail route.

## Update vehicle imagery

1. Obtain a dealer-approved sequence, including its source and usage terms. The viewer expects sequential filenames starting at 01. Store the original files under `spins/<vehicle-id>/`.
2. In `views.json`, set the Toyota Yemen path relative to `https://www.toyotayemen.com/wp-content/uploads/`, including the filename prefix. Set `format`, `frames` and the four 1-based `angles` for three-quarter, front, side and rear views. Enable `reverse` for a sequence running the other way.
3. Set each pin to `[horizontal percent from left, vertical percent from top]` measured on the full reference frame including margins. Test both text directions. Restart Vite after adding local files.
4. Vite resolves private files at build time. Verify the image requests in the browser and test rotation through the wrap point. A build that includes private frames also contains those assets. Keep it within the approved audience.

A future 3D integration needs a licensed file for the correct generation, inspection of its mesh hierarchy and permission to distribute it in a browser. Only groups that genuinely exist in that file should move independently. Keep any GLB renderer in its own module alongside the photographic fallback.

## Sources and limitations

Toyota Yemen supplies the specifications and family photographs. Equipment and paint can vary by trim. Each vehicle record includes the image and page URLs.

| Vehicle | Demonstration configuration | Evidence |
| --- | --- | --- |
| Land Cruiser | 2022 GXR V6 petrol, 4.0 L, 271 hp, 6-speed automatic, 4×4 | [Toyota Yemen](https://www.toyotayemen.com/en/vehicle-family/land-cruiser/) and [2022 launch](https://www.toyotayemen.com/en/land-cruiser-2022-launch-ceremony-sanaa-aden/). Exact trim-year pairing needs confirmation. |
| Hilux | 2027 double cab, 2.4 L diesel, 148 hp, 5-speed manual, 4×2 | [Toyota Yemen](https://www.toyotayemen.com/en/vehicle-family/hilux-2027/) |
| Prado | 2024 TX diesel, 2.8 L, 201 hp, 8-speed automatic, 4×4 | [Toyota Yemen](https://www.toyotayemen.com/en/vehicle-family/prado/). The year is indicative, based on the 2024 imagery. |
| Fortuner | 2023 2.7 L petrol, 164 hp, 5-speed automatic, 4×4 | [Toyota Yemen](https://www.toyotayemen.com/en/vehicle-family/fortuner/). The page names the 2023 vehicle and lists the configuration separately. |
| Camry | 2025 GLE, 2.5 L petrol, 201 hp, 8-speed automatic, front-wheel drive | [Toyota Yemen](https://www.toyotayemen.com/en/vehicle-family/camry/) |

The 52 parts come from [Toyota Saudi Arabia](https://parts.toyota.com.sa/en/), accessed on 25 December 2026. Each record links to its supplier page. Photos retain Abdul Latif Jameel Motors watermarks. Prices reflect the displayed VAT-inclusive price on that date, including discounts. They are Saudi reference prices. Bazara’a sets its own selling prices. Compatibility lists include older generations and regional variants. Verify the exact VIN before ordering.

### Explorer imagery and permissions

Toyota Yemen published the exterior frames used for this dealer-requested internal demonstration. The vehicle pages above link to the source galleries. File paths in `views.json` reproduce each original URL. The 179 original frames total about 8.9 MB. Local copies live in the private workspace under `spins/`, outside Git. The source archive uses online URLs or the existing local single-photo fallback. The company brief is the basis for internal review. No separate public redistribution license was located. Obtain written authorization from the respective rights holders before publishing the images, a production build or a public asset archive.

| Vehicle | Reference frame and sequence | Notes |
| --- | --- | --- |
| Land Cruiser | [Dark grey 01](https://www.toyotayemen.com/wp-content/uploads/2026/10/lc300-360-darkgrey-v3-01.webp), 35 views | LC300 |
| Hilux | [Silver 12](https://www.toyotayemen.com/wp-content/uploads/2026/10/hilux-2027-360-silver-v1-12.webp), 12 views | 2027 double cab. The source is limited to 640×360 and has larger angular steps. |
| Prado | [Gold 01](https://www.toyotayemen.com/wp-content/uploads/2024/10/pgw01.jpg), 24 views | 250 series. Sequence direction is reversed in the viewer. |
| Fortuner | [Black 47](https://www.toyotayemen.com/wp-content/uploads/2026/10/fortuner-360-black-v6-47.webp), 48 views | Facelift family image |
| Camry | [Bronze 59](https://www.toyotayemen.com/wp-content/uploads/2026/10/camry-360-bronze-v5-59.webp), 60 views | XV80 family image |

Product image attribution and source links are in the parts section above. The homepage background was generated with OpenAI ImageGen. Toyota and supplier trademarks remain with their respective owners. Vite uses MIT, Lucide uses ISC and MIT, and IBM Plex Sans Arabic uses SIL Open Font License 1.1.

### 3D candidates reviewed

These are research leads. No third-party mesh was integrated or purchased. Sketchfab requires [authenticated downloads](https://sketchfab.com/developers/download-api/guidelines). For a candidate, obtain the original file via the platform, confirm provenance, trim and intended distribution rights, then inspect the geometry, materials and separated components. A listing preview alone cannot establish those details.

| Vehicle | Candidate and action needed |
| --- | --- |
| Land Cruiser | [YOYO on Sketchfab](https://sketchfab.com/3d-models/300-land-cruiser-60b30561361645bc9e16a8f299ce8f28) lists CC BY 4.0. Sign in, confirm creator provenance and include attribution if accepted. [Ddiaz Design’s VX.R](https://sketchfab.com/3d-models/2022-toyota-land-cruiser-300-vxr-3dfcd7904cdb4e52afa3ce59fa59e1a5) is CC BY-NC-SA and needs separate commercial permission. [Fab listing](https://www.fab.com/listings/1956f368-ff3c-4705-803c-a2c54b203137?lang=en) requires an entitlement and license check. |
| Hilux | [2026 Hilux on CGTrader](https://www.cgtrader.com/3d-models/vehicle/truck/2026-toyota-hilux) advertises GLB. Confirm the 2027 diesel variant, get purchase approval and verify browser delivery rights. |
| Prado | [ROH3D’s 2024 Prado](https://payhip.com/b/A684d) requires a purchase and license check. [CGTrader 250](https://www.cgtrader.com/3d-models/car/suv/toyota-land-cruiser-2025) also needs trim and distribution review. |
| Fortuner | [echobeatstudios on Sketchfab](https://sketchfab.com/3d-models/toyota-fortuner-2023-ca3a3e3658774e819931df84caf0818a) lists CC BY 4.0. Sign in, verify authorship and quality, and credit the creator if accepted. |
| Camry | [Ddiaz Design XV80 Hybrid](https://sketchfab.com/3d-models/2025-toyota-camry-xv80-hybrid-53f8cbf2483940fba956f4e740a3a4ae) is CC BY-NC-SA and a different drivetrain. [CGTrader Camry 2025](https://www.cgtrader.com/3d-models/car/concept-car/toyota-camry-2025) requires purchase approval and a distribution license check. |

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Blank page or missing images | Use the Vite URL. Check the browser Network panel for missing files and case-sensitive names. |
| Rotation unavailable | Check the local filenames, `views.json`, and network access to Toyota Yemen. The local vehicle photo and the assembly list remain available. |
| Cropped vehicle or misplaced hotspots | Verify the first angle, adjust pin percentages and test at mobile width. Check `explorer.css` for per-vehicle sizing. |
| Empty category | Check the assembly key and clear the model and search filters. |
| Arabic typography looks incorrect | Check the local font requests and document language and direction. |
| Checkout stays open | Complete all fields. Enter a phone number with 7–20 digits, spaces or plus signs. |

## Presentation guide

1. Start on the Arabic homepage. Choose the Land Cruiser and introduce the 360° viewer using Toyota Yemen’s exterior photos.
2. Drag to rotate, choose the rear thumbnail, zoom in, drag to pan and reset. Explain that the viewer loads one model’s photos at a time.
3. Tap Brakes on the reference view. Enlarge a supplier photograph and use the back button in the panel to show all nine categories. Explain how the assembly key connects a hotspot to the catalog.
4. Open a product. Point out the OEM code, supplier photo, Saudi reference price and model years. Explain the VIN confirmation step.
5. Add a part, change its quantity and check out with sample details. Show the demonstration order number.
6. Switch to English. Show the Camry and Hilux to demonstrate the different models and the change in text direction.

For the technical discussion, explain that vehicle and part updates are JSON edits, the photo viewer loads only when needed, and checkout runs entirely in the browser.
