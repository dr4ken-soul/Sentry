# Voice models and samples

The approval samples use Piper voices from the public `rhasspy/piper-voices` repository:

- `en_GB-alan-medium`
- `en_GB-jenny_dioco-medium`
- `en_GB-northern_english_male-medium`
- `en_GB-semaine-medium`

Model source: https://huggingface.co/rhasspy/piper-voices/tree/main/en/en_GB

Piper voice models are distributed under the MIT licence in the repository's model card. The selected voice and exact model URL will be recorded in the final narration credits. Large model binaries are not committed; `scripts/fetch-voice-models.sh` reproduces them.
