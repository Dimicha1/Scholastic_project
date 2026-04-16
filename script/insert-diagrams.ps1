param(
  [Parameter(Mandatory = $true)]
  [string]$DocumentPath
)

$ErrorActionPreference = "Stop"

$resolvedDocumentPath = (Resolve-Path -LiteralPath $DocumentPath).Path
$projectRoot = Split-Path -Parent $PSScriptRoot
$diagramsDir = Join-Path $projectRoot "docs\diagrams"

$items = @(
  @{ Image = Join-Path $diagramsDir "er-diagram.svg"; Caption = "Фигура 1. ER диаграма на базата данни на системата" },
  @{ Image = Join-Path $diagramsDir "use-case-diagram.svg"; Caption = "Фигура 2. UML диаграма на случаите на употреба" },
  @{ Image = Join-Path $diagramsDir "component-diagram.svg"; Caption = "Фигура 3. UML компонентна диаграма на архитектурата" },
  @{ Image = Join-Path $diagramsDir "class-diagram.svg"; Caption = "Фигура 4. UML класова диаграма на основните модели" },
  @{ Image = Join-Path $diagramsDir "sequence-publish-approval.svg"; Caption = "Фигура 5. UML диаграма на последователността за процеса по одобрение" },
  @{ Image = Join-Path $diagramsDir "activity-diagram-post-visibility.svg"; Caption = "Фигура 6. UML диаграма на дейностите за логиката на видимост" }
)

function AppendImageToEnd {
  param(
    [object]$Document,
    [string]$ImagePath,
    [string]$CaptionText
  )

  $insertRange = $Document.Range($Document.Content.End - 1, $Document.Content.End - 1)
  $insertRange.InsertBreak(7)
  $insertRange.Collapse(0)
  $insertRange.InsertParagraphAfter() | Out-Null
  $insertRange.Collapse(0)

  $shape = $Document.InlineShapes.AddPicture($ImagePath, $false, $true, $insertRange)
  $shape.LockAspectRatio = $true
  if ($shape.Width -gt 420) {
    $shape.Width = 420
  }

  $captionRange = $Document.Range($shape.Range.End, $shape.Range.End)
  $captionRange.InsertParagraphAfter() | Out-Null
  $captionRange.Collapse(0)
  $captionRange.Text = $CaptionText
  $captionRange.Style = "Normal"
  $captionRange.ParagraphFormat.Alignment = 1
  $captionRange.Font.Name = "Times New Roman"
  $captionRange.Font.Size = 11
  $captionRange.Font.Italic = $true
  $captionRange.InsertParagraphAfter() | Out-Null
}

$word = $null
$document = $null

try {
  $word = New-Object -ComObject Word.Application
  $word.Visible = $false
  $word.DisplayAlerts = 0

  $document = $word.Documents.Open($resolvedDocumentPath)

  foreach ($item in $items) {
    AppendImageToEnd -Document $document -ImagePath $item.Image -CaptionText $item.Caption
  }

  $document.Save()
}
finally {
  if ($document -ne $null) {
    $document.Close()
  }
  if ($word -ne $null) {
    $word.Quit()
  }
}
