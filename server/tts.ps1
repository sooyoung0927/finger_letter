# Reads TTS_TEXT with the Windows voice for TTS_LANG and writes a WAV to stdout.
# Keep this file ASCII: Windows PowerShell 5.1 misreads UTF-8 without a BOM.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
$voice = $synth.GetInstalledVoices([Globalization.CultureInfo]$env:TTS_LANG) | Select-Object -First 1
if (-not $voice) { throw "No installed voice for $env:TTS_LANG" }
$synth.SelectVoice($voice.VoiceInfo.Name)
$wav = New-Object System.IO.MemoryStream
$synth.SetOutputToWaveStream($wav)
$synth.Speak($env:TTS_TEXT)
$synth.Dispose()
$bytes = $wav.ToArray()
$stdout = [Console]::OpenStandardOutput()
$stdout.Write($bytes, 0, $bytes.Length)
$stdout.Flush()
