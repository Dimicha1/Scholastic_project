param(
  [Parameter(Mandatory = $true)]
  [string]$DocumentPath
)

$ErrorActionPreference = "Stop"

function Decode-Utf8Base64 {
  param([string]$Value)
  return [System.Text.Encoding]::UTF8.GetString([System.Convert]::FromBase64String($Value))
}

function Replace-AllText {
  param(
    [object]$Document,
    [string]$FindText,
    [string]$ReplaceWith
  )

  $range = $Document.Content
  $find = $range.Find
  $find.ClearFormatting()
  $find.Replacement.ClearFormatting()
  $find.Text = $FindText
  $find.Replacement.Text = $ReplaceWith
  $find.Forward = $true
  $find.Wrap = 1
  $find.Format = $false
  $find.MatchCase = $false
  $find.MatchWholeWord = $false
  $find.MatchWildcards = $false
  $find.Execute($FindText, $false, $false, $false, $false, $false, $true, 1, $false, $ReplaceWith, 2) | Out-Null
}

$resolvedDocumentPath = (Resolve-Path -LiteralPath $DocumentPath).Path
$word = $null
$doc = $null

try {
  $word = New-Object -ComObject Word.Application
  $word.Visible = $false
  $word.DisplayAlerts = 0
  $doc = $word.Documents.Open($resolvedDocumentPath)

  $replacements = @(
    @{ Find = '0LTQuNCz0LjRgtCw0LvQvdC+IGJ1bGxldGluIGJvYXJkINC/0YDQvtGB0YLRgNCw0L3RgdGC0LLQvg=='; Replace = '0LTQuNCz0LjRgtCw0LvQvdCwINC/0LvQsNGC0YTQvtGA0LzQsCDRgtC40L8g0LjQvdGE0L7RgNC80LDRhtC40L7QvdC90L4g0YLQsNCx0LvQvg==' },
    @{ Find = 'Mi40LiDQn9C+0YLRgNC10LHQuNGC0LXQu9GB0LrQuCDRgNC+0LvQuCDQuCB1c2UgY2FzZXM='; Replace = 'Mi40LiDQn9C+0YLRgNC10LHQuNGC0LXQu9GB0LrQuCDRgNC+0LvQuCDQuCDQvtGB0L3QvtCy0L3QuCDRgdC70YPRh9Cw0Lgg0L3QsCDRg9C/0L7RgtGA0LXQsdCw' },
    @{ Find = '0J7RgdC90L7QstC90LjRgtC1INGB0YbQtdC90LDRgNC40Lgg0LfQsCDRgNCw0LHQvtGC0LAg0LzQvtCz0LDRgiDQtNCwINCx0YrQtNCw0YIg0YTQvtGA0LzRg9C70LjRgNCw0L3QuCDQutCw0YLQviB1c2UgY2FzZXMu'; Replace = '0J7RgdC90L7QstC90LjRgtC1INGB0YbQtdC90LDRgNC40Lgg0LfQsCDRgNCw0LHQvtGC0LAg0LzQvtCz0LDRgiDQtNCwINCx0YrQtNCw0YIg0YTQvtGA0LzRg9C70LjRgNCw0L3QuCDQutCw0YLQviDQvtGB0L3QvtCy0L3QuCDRgdC70YPRh9Cw0Lgg0L3QsCDRg9C/0L7RgtGA0LXQsdCwLg==' },
    @{ Find = 'VU1MIFVzZSBDYXNlINC00LjQsNCz0YDQsNC80LA='; Replace = 'VU1MINC00LjQsNCz0YDQsNC80LAg0L3QsCDRgdC70YPRh9Cw0LjRgtC1INC90LAg0YPQv9C+0YLRgNC10LHQsA==' },
    @{ Find = 'cmVzcG9uc2l2ZSDQtNC40LfQsNC50L0='; Replace = '0LDQtNCw0L/RgtC40LLQtdC9INC00LjQt9Cw0LnQvSAocmVzcG9uc2l2ZSBkZXNpZ24p' },
    @{ Find = '0YDQsNC30LTQtdC70LXQvSDQvdCwINGC0LDQsdC+0LLQtQ=='; Replace = '0YDQsNC30LTQtdC70LXQvSDQvdCwINGA0LDQt9C00LXQu9C4ICjRgtCw0LHQvtCy0LUp' },
    @{ Find = 'OC4g0JjQt9C/0L7Qu9C30LLQsNC90LAg0LvQuNGC0LXRgNCw0YLRg9GA0LAg0Lgg0YDQtdGB0YPRgNGB0Lg='; Replace = 'OC4g0JjQt9C/0L7Qu9C30LLQsNC90LAg0LvQuNGC0LXRgNCw0YLRg9GA0LA=' },
    @{ Find = 'OS41LiDQn9GA0LXQv9C+0YDRitGH0LDQvdC4INC/0YDQuNC70L7QttC10L3QuNGPINC60YrQvCDQvdCw0YHRgtC+0Y/RidC40Y8g0L/RgNC+0LXQutGC'; Replace = 'OS41LiDQndCw0YHQvtC60Lgg0LfQsCDQtNC+0L/RitC70LLQsNC90LUg0L3QsCDQv9GA0LjQu9C+0LbQtdC90LjRj9GC0LA=' },
    @{ Find = 'VXNlIENhc2Ug0LTQuNCw0LPRgNCw0LzQsA=='; Replace = '0LTQuNCw0LPRgNCw0LzQsCDQvdCwINGB0LvRg9GH0LDRgtCwINC90LAg0YPQv9C+0YLRgNC10LHQsA==' }
  )

  foreach ($item in $replacements) {
    Replace-AllText -Document $doc -FindText (Decode-Utf8Base64 $item.Find) -ReplaceWith (Decode-Utf8Base64 $item.Replace)
  }

  $heading1Count = 0
  foreach ($paragraph in $doc.Paragraphs) {
    $text = $paragraph.Range.Text.Replace("`r", "").Trim()
    if ([string]::IsNullOrWhiteSpace($text)) { continue }

    $styleName = ""
    try { $styleName = $paragraph.Range.Style.NameLocal } catch { }

    if ($styleName -eq "Heading 1") {
      $heading1Count++
      $paragraph.Range.Font.Name = "Times New Roman"
      $paragraph.Range.Font.Color = 0
      if ($heading1Count -gt 1) {
        $paragraph.Range.InsertBreak(7)
      }
    }

    if ($styleName -eq "Heading 2") {
      $paragraph.Range.Font.Name = "Times New Roman"
      $paragraph.Range.Font.Color = 0
    }
  }

  $doc.Save()
}
finally {
  if ($doc -ne $null) { $doc.Close() }
  if ($word -ne $null) { $word.Quit() }
}
