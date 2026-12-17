# Upstream issue triage

Audited against `numandev1/react-native-compressor` open issues on 2026-04-27 and compared with the current tree in this fork.

Legend:
- `real` = credible library issue
- `fixed here` = addressed in this branch
- `duplicate` = same root cause as another issue
- `stale` = issue targets code that is no longer present in the current tree
- `needs info` = not enough detail to prove a library defect
- `feature` = request, not a bug
- `not a bug` = current expectation does not match exposed API

| Issue | Triage | Notes |
| --- | --- | --- |
| #414 | real, fixed here | `Image.compress` decoded at full native resolution before resizing, which OOM-crashes lower-RAM devices on batches of large photos. iOS now decodes downsampled and upright in one ImageIO step; Android manual mode (file and base64) uses `inSampleSize`. Both fit inside `maxWidth`/`maxHeight` without upscaling. Android also stops copying the source's `Orientation` and size EXIF tags onto the already-rotated output, which told viewers to rotate it a second time. |
| #430 | real, fixed here | iOS `Image.compress` aborted the app instead of rejecting when the image was missing or undecodable, and on encoding, metadata or write failures: those paths raised `NSException` or force-unwrapped, and Swift's `do/catch` in `ImageMain` can't catch an Objective-C exception. This branch throws Swift errors that `ImageMain` turns into promise rejections (including inside the async `getAbsoluteImagePath` callback). The Release-only `vImageScale_ARGB8888` use-after-free and the stretched-rotation case from the same report are gone with the #414 decode path, which no longer uses `manualResize` / `scaleAndRotateImage`. |
| #413 | real, fixed here | Android `Audio.compress` decoded non-WAV input with jlayer, which only handles MP3, so m4a/AAC, ogg, flac, ... became empty WAVs and LAME encoded silence. Ported from v1 1.19.3: a MediaCodec `AudioTranscoder` decodes any supported input to PCM WAV, and failures now reject instead of resolving with the original file. |
| #300 | real, fixed here | Android: cancelling one video compression stopped every compression in flight (process-wide `isRunning`). Ported upstream #420: per-compression cancel flag, and the promise settles exactly once. |
| #428 | real, fixed here | Android `Video.compress` rejected with the bare `CodecException` message, which is usually empty, so every codec failure read the same. This branch appends `CodecException.diagnosticInfo` (e.g. `android.media.MediaCodec.error_neg_12` = `NO_MEMORY`) to the rejection message. |
| #423 | real, fixed here | Android `Video.compress` rejects with `NO_MEMORY` on Samsung Exynos encoders (`c2.exynos.h264.encoder`) at higher resolutions (e.g. 1080p manual mode). #399 set `KEY_PRIORITY = 0` + `KEY_OPERATING_RATE = Short.MAX_VALUE`; Exynos accepts them in `configure()` but fails `start()` ("real-time(32767 fps) is not supported"), which the `prepareEncoder` fallback doesn't cover. Small `auto` outputs (360×640) still fit the realtime budget. This branch removes both keys. Verified on a Galaxy A56 (Exynos 1580): 1080p manual fails with the keys and succeeds without them (94.1 MB → 32.0 MB). |
| #406 | real, fixed here | Nitro module not linked in Android **release** builds (works in debug). R8 strips the `HybridCompressor` implementation, which is instantiated from C++/JNI by class name (`NitroCompressorOnLoad.cpp` `kJavaDescriptor`) and was the only Nitro class lacking keep protection — the generated spec has `@DoNotStrip @Keep`, but the hand-written impl didn't. This branch annotates `HybridCompressor` with `@DoNotStrip @Keep` (the same convention nitrogen and other Nitro modules like react-native-mmkv use), so no consumer ProGuard rules are needed. Verified with a minified release build: without the annotation R8 lists the class in `usage.txt` (removed); with it, the class + no-arg constructor are kept in `mapping.txt`. |
| #404 | real, fixed here | Android Nitro module failed to compile on older React Native: the bridge `Promise.reject(...)` `code` parameter is non-null `String` on older RN but nullable `String?` on RN 0.85, and Kotlin's invariant override params can't satisfy both. This branch rewrites `NitroPromiseAdapter` in Java (nullability-erased override matching) so one implementation compiles across all RN versions. |
| #400 | real, fixed here | iOS regression from #392: H.264 `videoOutputConfiguration` added `AVVideoExpectedSourceFrameRateKey` / `AVVideoAverageNonDroppableFrameRateKey`, which `canApply(...)` accepts but the iOS encoder silently drops the video track for, yielding an audio-only MP4 reported as success. This branch removes those keys and verifies the exported file actually contains a video track. |
| #398 | real, fixed here | Android could not compress Dolby Vision `.MOV` inputs (iPhone HDR): `MediaCodec.createDecoderByType("video/dolby-vision")` fails with `NAME_NOT_FOUND` on devices without a Dolby Vision decoder. This branch remaps the input to its backward-compatible HEVC/AVC base layer when possible, and otherwise fails with a clear, actionable error. |
| #390 | not a bug | Reports `start` / `end` time behavior for video compression, but the current public video API does not expose trim parameters. |
| #387 | needs info | Gradle binary store corruption looks environment-specific; report does not isolate a library code change. |
| #384 | needs info | Performance question, not a reproducible defect report. |
| #383 | real, fixed here | Android transcode pipeline can blow up on pathological audio metadata (`uint32 overflow`). This branch skips unsupported copied audio metadata instead of crashing. |
| #382 | needs info | “Works in dev, fails in prod” has no logs or repro app. |
| #381 | feature | Nitro Modules migration request. |
| #380 | real, fixed here | Android manual compression could produce invalid tiny files when `maxSize` generated odd dimensions or invalid output. This branch normalizes dimensions and rejects invalid output files. |
| #377 | real, fixed here | Android auto compression was overly aggressive. This branch switches to adaptive bitrate + frame-rate caps for high-res sources. |
| #376 | duplicate | Same symptom family as #380 / #369: invalid tiny Android outputs on specific devices. |
| #375 | real, fixed here | Quality complaint is consistent with the old hard bitrate cap. Adaptive bitrate selection in this branch directly targets it. |
| #371 | duplicate | Likely another Android video transcode failure in the same cluster as #343 / #380 / #376. |
| #370 | stale | Current tree no longer imports `AssetsLibrary`; this is already gone. |
| #369 | real, fixed here | “Playable only in VLC” is credible output-container compatibility fallout. This branch fast-starts Android MP4 outputs and skips unsupported audio sample metadata that can produce incompatible containers. |
| #367 | stale | Same `AssetsLibrary` removal request as #370 / #362; already addressed in current sources. |
| #366 | real, fixed here | `libandroidlame.so` 16 KB page-size warning is addressed by the current `TAndroidLame` fork dependency already present in this tree. |
| #365 | real, fixed here | Android parsed bitrate metadata as `Int` and could overflow on bogus sentinel values. This branch now clamps metadata safely. |
| #364 | real, fixed here | Manual compression crash report is credible; manual-path sizing, metadata, output validation, and audio-container hardening in this branch address the likely causes. |
| #363 | real, fixed here | iOS assumed a video track existed and could crash on audio-only MP4 files. This branch now guards that path. |
| #362 | stale | Another `AssetsLibrary` build failure that no longer matches the current tree. |
| #358 | feature | Live photo optimization request. |
| #356 | real, fixed here | Android AGP 8+ `BuildConfig` generation issue. This branch enables `buildConfig` in the library Gradle file. |
| #354 | stale | Old Android build failure references the previous `AndroidLame-kotlin` dependency coordinates, which are no longer in this tree. |
| #353 | feature | Audio speed-up request. |
| #352 | real, fixed here | Thumbnail generation now retries with tolerant frame extraction and reports a deterministic error when no frame can be decoded. |
| #348 | stale | Report targets `1.11.0` Gradle sync behavior with minimal details; no matching current-tree defect was found. |
| #347 | real, fixed here | Image quality is now clamped consistently before JPEG encoding on Android and iOS. |
| #345 | stale | Current tree has only one TurboModule spec (`src/Spec/NativeCompressor.ts`); the duplicate-spec issue no longer matches HEAD. |
| #343 | real, fixed here | Repeated 4k Android compression failures line up with old manual sizing/bitrate behavior. This branch reworks the compression profile for high-res inputs. |
| #318 | stale | Old dependency-resolution issue references outdated dependency coordinates and repository/network failures. |
| #308 | duplicate | Broad “sometimes compresses, sometimes not” report fits the Android video-quality/output cluster but lacks a repro sample. |
| #302 | needs info | Slow compression is a product concern, but the report is only a timing complaint with no reproducible defect. |
| #263 | real, fixed here | iOS background upload now accumulates response data and returns the response body string like Android. |

## Main clusters

### Android video compression cluster

These are all likely manifestations of the same area and should be tracked together:

- #343
- #375
- #376
- #377
- #380
- #369
- #371
- #308

This branch addresses the most obvious causes in that cluster:

- odd output dimensions
- brittle bitrate heuristics
- no frame-rate cap for high-resolution sources
- success being reported for invalid output files
- overflow-prone metadata parsing

### Already obsolete issues

These should be closed upstream unless a current repro still exists on the latest code:

- #345
- #354
- #362
- #367
- #370
- #318

## Minor fixes made in this branch

- Expo plugin: add `tools:replace` for the `<application>` attributes (`allowBackup`, `label`, `supportsRtl`) the app sets, so TAndroidLame's manifest no longer fails the merge (e.g. `allowBackup="false"`); README documents the same fix for bare apps
- Android: register the Nitrogen Kotlin sources in `kotlin.srcDirs` for AGP 9 (upstream #435)
- iOS: `Image.compress` rejects the promise instead of raising an `NSException` that aborts the app (upstream #411, since rewritten by upstream #415, see #430 below). Unlike v1's #413, which kept the `raise()` ahead of its new `throw` and so still aborted, these remove the raises
- iOS: `NextLevelSessionExporter` completes exactly once on every failure path, so `Video.compress` no longer hangs (upstream #421)
- Android: decode non-WAV audio through MediaCodec instead of jlayer before LAME encoding (#413)
- Android: per-compression video cancellation; the promise settles exactly once and partial output is deleted (upstream #420, #300)
- Android: enable `buildConfig` generation for AGP 8+ builds
- Android: clamp metadata parsing and reject invalid transcode output
- Android: adaptive video compression profile for high-resolution inputs
- Android: fast-start compressed MP4 outputs and skip unsupported copied audio sample metadata
- Android: decode the backward-compatible base layer of Dolby Vision `.MOV` inputs, or fail with a clear error (#398)
- Android/iOS: clamp image and thumbnail JPEG quality values
- Android/iOS: harden thumbnail frame extraction for difficult source videos
- iOS: guard missing video tracks and use the same adaptive sizing/bitrate strategy
- iOS: drop unsupported H.264 frame-rate keys and verify the output has a video track to prevent silent audio-only results (#400)
- iOS: return background-upload response bodies consistently
- Android: annotate the `HybridCompressor` impl with `@DoNotStrip @Keep` so the Nitro `Compressor` HybridObject (instantiated via JNI by name) survives R8 in consumer release builds (#406)
- Android: rewrite `NitroPromiseAdapter` in Java so the Nitro module compiles across all React Native versions regardless of `Promise.reject`'s `code` nullability (#404)
- iOS: `getVideoMetaData` could never settle — audio-only files and paths not starting with `file://` fell through every branch without resolving or rejecting, hanging the caller's `await` forever. Every path now settles
- Android: `getVideoMetaData` threw a null-pointer exception on audio-only and unusual files, because width/height/duration were read with `!!` and those keys are legitimately absent
- Android: `getVideoMetaData` leaked its `MediaMetadataRetriever` — opened and never released on any path. Now released in a `finally`
- Android: `getImageMetaData` returned `NaN` for `ImageWidth`/`ImageHeight` on any image without EXIF (PNGs, screenshots, WebP, most edited images), because dimensions were read from the EXIF tags rather than the decoder. Now read from a bounds-only header decode
- Android: `getImageMetaData` could reject the whole call for an image with no EXIF block, and could not read HEIC/WebP/PNG/DNG metadata on many devices (deprecated framework EXIF reader, now AndroidX)
- Android/iOS: widened both metadata responses and made them identical in shape across platforms — rotation and display dimensions, codec, bitrate, HDR/colour transfer, audio track details, parsed GPS. Breaking: the image response renames `ImageWidth`/`ImageHeight`/`Orientation` and drops the raw `exif` passthrough; the video response drops the undeclared Android-only `creationTime`
- Android: drop `KEY_PRIORITY`/`KEY_OPERATING_RATE` from the encoder format so Exynos H.264 encoders don't fail `start()` with `NO_MEMORY` (#423)
- Android: name the codec error (`CodecException.diagnosticInfo`) when video compression fails (#428)
- Android/iOS: downsample while decoding in `Image.compress` to avoid OOM on large photos, and fit manual output inside both bounds without upscaling (#414)
- iOS: reject the `Image.compress` promise instead of crashing on missing or undecodable images and on encoding, metadata or write failures (#430)
- Android/iOS: metadata review follow-ups (#418) — Android `getVideoMetaData` rejects files with no audio/video track (`INVALID_MEDIA`, like iOS) and reads `frameCount` from `METADATA_KEY_VIDEO_FRAME_COUNT`; image `dpiX`/`dpiY` omitted for unitless EXIF resolution; ISO-6709 parsing only accepts in-range decimal degrees instead of misreading degrees/minutes forms
- iOS: `Audio.compress` picks an AAC bit rate the encoder supports for the output sample rate/channels instead of failing with "Cannot Encode Media" (-11861 / -12651), e.g. on low-sample-rate mono recordings
- iOS: `Audio.compress` honours `bitrate`/`samplerate`/`channels` again, and `backgroundUpload` honours `uploadType: MULTIPART`; since the Nitro migration both were read with `as? Int`, which never matches the Swift `Double` Nitro passes, so they silently fell back to defaults
