param(
  [Parameter(Mandatory = $true)]
  [string]$DocumentPath,
  [Parameter(Mandatory = $true)]
  [string]$OutputPath
)

$ErrorActionPreference = "Stop"

$resolvedDocumentPath = (Resolve-Path -LiteralPath $DocumentPath).Path
$resolvedOutputPath = [System.IO.Path]::GetFullPath($OutputPath)

$word = $null
$doc = $null
$lines = New-Object System.Collections.Generic.List[string]

try {
  $word = New-Object -ComObject Word.Application
  $word.Visible = $false
  $word.DisplayAlerts = 0
  $doc = $word.Documents.Open($resolvedDocumentPath, $false, $true)

  $index = 0
  foreach ($paragraph in $doc.Paragraphs) {
    $text = $paragraph.Range.Text.Replace("`r", " ").Replace("`a", " ").Trim()
    if (-not [string]::IsNullOrWhiteSpace($text)) {
      $index++
      $styleName = ""
      try {
        $styleName = $paragraph.Range.Style.NameLocal
      } catch {
        $styleName = "UNKNOWN"
      }
      $lines.Add("[$index] [$styleName] $text")
    }
  }

  [System.IO.File]::WriteAllLines($resolvedOutputPath, $lines, [System.Text.Encoding]::UTF8)
}
finally {
  if ($doc -ne $null) { $doc.Close() }
  if ($word -ne $null) { $word.Quit() }
}
