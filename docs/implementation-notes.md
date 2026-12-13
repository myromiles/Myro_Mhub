# Implementation notes from the uploaded source archive

## Files confirmed in the archive
- `app/src/main/java/com/streamflixreborn/streamflix/providers/FilmPalastProvider.kt`
- `app/src/main/java/com/streamflixreborn/streamflix/models/Video.kt`
- `app/src/main/java/com/streamflixreborn/streamflix/extractors/Extractor.kt`
- `app/src/main/java/com/streamflixreborn/streamflix/extractors/VoeExtractor.kt`
- `app/src/main/java/com/streamflixreborn/streamflix/extractors/BigWarpExtractor.kt`
- `app/src/main/java/com/streamflixreborn/streamflix/utils/TmdbUtils.kt`

## Filmpalast behavior found in source
- Default base URL: `https://filmpalast.to/`; language: `de`.
- Home: featured slider selector `div.headerslider ul#sliderDla li`; movie cards `div#content article`; series home `serien/view/page/1`.
- Search: `search/title/{query}` and paged search.
- Movies: `movies/new/page/{page}`.
- Series: `serien/view/page/{page}`.
- Details: `stream/{id}`.
- Genre: `search/genre/{genre}/{page}`.
- Stream-server list: `ul.currentStreamLinks`; hoster label `li.hostBg p.hostName`; link from `a[href]` or `a[data-player-url]`.
- Kotlin provider marks names containing `bigwarp` or `vinovo` as VLC-only.
- Kotlin `getVideo` follows a redirect, has a special VOE URL transformation, then calls the global extractor registry.
- `Video.kt` is under `models/Video.kt`, not a standalone top-level `Video` package.
- `TmdbUtils` conditionally enriches details when `UserPreferences.enableTmdb` is enabled.

## Porting boundary
The browser/mHub addon cannot execute Android Kotlin, Retrofit, OkHttp, JsoupConverterFactory, Android preferences or the Kotlin extractor registry directly. Those behaviors need a separate JavaScript implementation and must be tested against the actual VYPN/mHub host. This starter intentionally exposes hoster pages as website sources rather than claiming to resolve them.
