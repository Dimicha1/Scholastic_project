param(
  [Parameter(Mandatory = $true)]
  [string]$DocumentPath
)

$ErrorActionPreference = "Stop"

function Find-HeadingRangeByPrefix {
  param(
    [Parameter(Mandatory = $true)] $Document,
    [Parameter(Mandatory = $true)] [string]$Prefix
  )

  foreach ($paragraph in $Document.Paragraphs) {
    $styleName = ""
    try {
      $styleName = [string]$paragraph.Range.Style.NameLocal
    } catch {
      $styleName = [string]$paragraph.Range.Style
    }

    $text = ($paragraph.Range.Text -replace "[`r`a]+", "").Trim()
    if ($styleName -like "Heading 1" -or $styleName -like "*Heading 1*" -or $styleName -like "*1*") {
      if ($text.StartsWith($Prefix)) {
        return $paragraph.Range.Duplicate
      }
    }
  }

  throw "Could not find heading with prefix: $Prefix"
}

$resolvedPath = (Resolve-Path -LiteralPath $DocumentPath).Path
$dir = Split-Path -Parent $resolvedPath
$baseName = [System.IO.Path]::GetFileNameWithoutExtension($resolvedPath)
$extension = [System.IO.Path]::GetExtension($resolvedPath)
$backupPath = Join-Path $dir ($baseName + " - BACKUP before swapping sections 3 and 4" + $extension)

Copy-Item -LiteralPath $resolvedPath -Destination $backupPath -Force

$word = New-Object -ComObject Word.Application
$word.Visible = $false
$word.DisplayAlerts = 0

try {
  $document = $word.Documents.Open($resolvedPath, $false, $false)

  $heading3 = Find-HeadingRangeByPrefix -Document $document -Prefix "3."
  $heading4 = Find-HeadingRangeByPrefix -Document $document -Prefix "4."
  $heading5 = Find-HeadingRangeByPrefix -Document $document -Prefix "5."

  $section3 = $document.Range($heading3.Start, $heading4.Start)
  $section4 = $document.Range($heading4.Start, $heading5.Start)
  $combined = $document.Range($heading3.Start, $heading5.Start)

  $tempDoc4 = $word.Documents.Add()
  $tempDoc4.Range().FormattedText = $section4.FormattedText
  $tempDoc3 = $word.Documents.Add()
  $tempDoc3.Range().FormattedText = $section3.FormattedText

  $combined.Text = ""
  $insertRange = $document.Range($heading3.Start, $heading3.Start)
  $insertRange.FormattedText = $tempDoc4.Range().FormattedText

  $insertAfter = $document.Range($insertRange.End, $insertRange.End)
  $insertAfter.FormattedText = $tempDoc3.Range().FormattedText

  $tempDoc4.Close(0)
  $tempDoc3.Close(0)

  $document.Save()
  $document.Close()

  Write-Output "Updated document: $resolvedPath"
  Write-Output "Backup created: $backupPath"
}
finally {
  if ($word -ne $null) {
    $word.Quit()
  }
}
