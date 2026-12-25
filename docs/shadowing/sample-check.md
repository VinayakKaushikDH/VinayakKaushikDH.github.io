# Two German clips under the microscope

On 25 December 2026 I checked two WAV previews from [Thorsten-Voice Mini](https://huggingface.co/datasets/Thorsten-Voice/TV-24kHz-2025.12-Neutral-FT-Mini). The dataset card specifies CC0 1.0. Both files decoded as mono, 24 kHz, signed 16-bit PCM. The table reports file measurements. It cannot confirm naturalness, transcript accuracy or suitability for a particular learner.

| ID  | Text from the dataset                      | File duration | Peak      | Quiet at start | Quiet at end |
| --- | ------------------------------------------ | ------------- | --------- | -------------- | ------------ |
| 35  | Möchtest du dazu noch ein Beispiel hören?  | 2.531 s       | −7.5 dBFS | 208 ms         | 512 ms       |
| 38  | Kann ich dir dabei irgendwie weiterhelfen? | 2.496 s       | −8.1 dBFS | Below minimum  | 337 ms       |

The files differ by just 35 ms in length. Their quiet margins differ much more. At a 150 ms minimum, the detector reports no initial quiet for clip 38. A second check with 10 ms windows puts its first window above −40 dBFS at 130 ms. Treat these boundaries as adjustable estimates. Silence detection can cut off a soft consonant.

**Why keep both clips?** Number 35 tests whether a visual comparison counts trailing space as slow speech. Number 38 makes a useful question to shadow, then adapt into a new offer of help. Neither tests generalization to another voice.

## Reproduce the measurements

Use the [dataset preview rows](https://datasets-server.huggingface.co/rows?dataset=Thorsten-Voice%2FTV-24kHz-2025.12-Neutral-FT-Mini&config=default&split=train&offset=34&length=4) for IDs 35 and 38. The zero-based rows are 34 and 37. The WAV previews referenced revision `afacb9d80927c36307dc16991c99b927ffa0a702`. Resolve fresh preview links from the rows. Signed URLs expire. No audio belongs in this research log.

Run [FFmpeg](https://ffmpeg.org/ffmpeg-filters.html) on each WAV. This check used version 9.0.2.

```sh
ffmpeg -hide_banner -i sample.wav -af 'silencedetect=noise=-40dB:d=0.15,volumedetect' -f null -
```

For the cross-check, split samples into consecutive blocks of 240. Compute the root mean square of each block divided by 32768, then take 20 times its base-10 logarithm. At −40 dBFS the first and last qualifying block edges were 200–2010 ms and 130–2160 ms respectively. Changing the cutoff to −30 dBFS moved the last edge of clip 38 to 2090 ms. Even on this clean signal the choice of threshold moves the result by 70 ms. Avoid millisecond pronunciation grades.
