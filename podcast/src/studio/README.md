# Recording new episodes

Everything the hosts say comes from a plain text script. Write the script, record it, listen back, build.

## One-time setup
1. Pick a work folder outside the repo and point `PP_WORK` at it: `export PP_WORK=~/pp-work`.
2. Put the voice in `$PP_WORK/models`: `kokoro-v1.0.onnx` and `voices-v1.0.bin`, from the [kokoro-onnx releases](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0) (Apache 2.0).
3. For the listen-back check, unpack `sherpa-onnx-nemo-parakeet-tdt-0.6b-v2-int8.tar.bz2` there too, from the [sherpa-onnx releases](https://github.com/k2-fsa/sherpa-onnx/releases/tag/asr-models).
4. Python 3.12: `pip install "misaki[en]==0.9.4" kokoro-onnx sherpa-onnx soundfile scipy` and spaCy's `en_core_web_sm`. If importing spaCy fails, remove `spacy-curated-transformers`; it isn't needed.
5. `ffmpeg` on the path. For `--art`, also Playwright and Pillow.

## An episode, start to finish
```
python3 src/studio/record.py cyber 1.1            # about 2 to 3 minutes on two CPU cores
python3 src/studio/check.py  cyber 1.1 2>/dev/null # transcribes every line and shows any that don't match
python3 src/build.py --art                         # encodes, writes data, feed, art and the offline list
```
Takes are cached line by line, so fixing one line only re-records that line.

## Script format
Lines at the top that start with `@` describe the episode. Below `---`, `#` starts a chapter and every other line is `Speaker: words`.

| In the script | What it does |
|---|---|
| `@match Idea :: Real-life thing :: Why it fits` | a card under "It's like" |
| `@term Word :: Plain meaning` | an entry under "Words" |
| `@faq Question :: Short answer` | an entry under "Questions"; there must be one for every `Q:` line, in the same order |
| `@story Name :: Source :: Link` | the real story and where it comes from |
| `T:` `J:` `Q:` | Tess, Jonah, a student asking a question |
| `J<:` / `J>:` | jumps in early / waits a beat first |
| `T-:` / `T+:` | says it slower / livelier |
| `[SIEM](/sˈɪm/)` | shows SIEM, says "sim". Common ones are already in `SAY` in `record.py` |

Chapters named `Intro` and `FAQ` get music.

## What makes an episode sound like the show
- Plain idea first, then the school word for it.
- Every idea gets something from a teenager's real life: a locker, a concert, a group chat, a round of golf.
- Jonah says what the listener is thinking, and sometimes gets it wrong.
- One true story per episode, checked against a source that's named in the script.
- Four questions people really ask, then the short version with a test tip.
- Short lines. If it looks like an essay, it'll sound like one.

## Adding a class
1. Give it an `id`, units with a paper colour, and flyer line breaks in `src/classes.json`, and set `live` to true.
2. Put its scripts in `src/scripts/<id>/`, numbered `unit.topic`.
3. Record, check and build as above. Home, search, offline saving and the feed pick it up by themselves.
