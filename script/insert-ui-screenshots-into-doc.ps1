param(
  [Parameter(Mandatory = $true)]
  [string]$DocumentPath
)

$ErrorActionPreference = "Stop"

function Find-HeadingRange {
  param(
    [object]$Document,
    [string]$Pattern,
    [int]$StartAt = 0
  )

  $range = $Document.Range($StartAt, $Document.Content.End)
  $find = $range.Find
  $find.ClearFormatting()
  $find.Text = $Pattern
  $find.Forward = $true
  $find.Wrap = 0
  $find.MatchWildcards = $false

  if ($find.Execute()) {
    return $range
  }

  return $null
}

function Set-ParagraphStyle {
  param(
    [object]$Paragraph,
    [int]$Alignment = 3,
    [bool]$Bold = $false,
    [bool]$Italic = $false,
    [int]$Size = 12,
    [int]$FirstLineIndent = 36,
    [int]$SpaceAfter = 6
  )

  $Paragraph.Range.Font.Name = "Times New Roman"
  $Paragraph.Range.Font.Size = $Size
  $Paragraph.Range.Font.Bold = $Bold
  $Paragraph.Range.Font.Italic = $Italic
  $Paragraph.Range.ParagraphFormat.Alignment = $Alignment
  $Paragraph.Range.ParagraphFormat.FirstLineIndent = $FirstLineIndent
  $Paragraph.Range.ParagraphFormat.SpaceAfter = $SpaceAfter
}

function Append-Paragraph {
  param(
    [object]$Document,
    [ref]$InsertPos,
    [string]$Text,
    [int]$Alignment = 3,
    [bool]$Bold = $false,
    [bool]$Italic = $false,
    [int]$Size = 12,
    [int]$FirstLineIndent = 36,
    [int]$SpaceAfter = 6
  )

  $range = $Document.Range($InsertPos.Value, $InsertPos.Value)
  $range.Text = $Text
  $range.InsertParagraphAfter() | Out-Null
  $para = $Document.Range($range.Start, $range.End).Paragraphs.Item(1)
  Set-ParagraphStyle -Paragraph $para -Alignment $Alignment -Bold $Bold -Italic $Italic -Size $Size -FirstLineIndent $FirstLineIndent -SpaceAfter $SpaceAfter
  $InsertPos.Value = $para.Range.End
}

function Append-Image {
  param(
    [object]$Document,
    [ref]$InsertPos,
    [string]$ImagePath,
    [int]$MaxWidth = 430
  )

  $range = $Document.Range($InsertPos.Value, $InsertPos.Value)
  $shape = $Document.InlineShapes.AddPicture($ImagePath, $false, $true, $range)
  $shape.LockAspectRatio = $true
  if ($shape.Width -gt $MaxWidth) {
    $shape.Width = $MaxWidth
  }

  $imgRange = $Document.Range($shape.Range.Start, $shape.Range.End)
  $imgRange.ParagraphFormat.Alignment = 1
  $imgRange.InsertParagraphAfter() | Out-Null
  $InsertPos.Value = $imgRange.End
}

$resolved = (Resolve-Path -LiteralPath $DocumentPath).Path
$dir = Split-Path -Parent $resolved
$baseName = [System.IO.Path]::GetFileNameWithoutExtension($resolved)
$backupPath = Join-Path $dir ($baseName + " - BACKUP before 9.4 screenshots.docx")
Copy-Item -LiteralPath $resolved -Destination $backupPath -Force

$screens = @(
  @{
    Path = 'c:\Users\dimic\Desktop\Screenshotsdsk\Screenshot 2026-04-15 190622.png'
    Caption = 'Фигура 7. Екран за вход в системата'
    Description = 'На изображението е представен екранът за вход, чрез който потребителите достъпват платформата чрез имейл и парола. Интерфейсът е структуриран ясно и осигурява бърз достъп до основната функционалност по автентикация.'
  },
  @{
    Path = 'c:\Users\dimic\Desktop\Screenshotsdsk\Screenshot 2026-04-15 192213.png'
    Caption = 'Фигура 8. Основна страница с публикации и филтри'
    Description = 'Показана е началната страница на платформата, в която се визуализират новини и събития, както и страничен панел с филтри по категории. Този екран демонстрира основния информационен поток и организацията на съдържанието за крайния потребител.'
  },
  @{
    Path = 'c:\Users\dimic\Desktop\Screenshotsdsk\Screenshot 2026-04-15 192600.png'
    Caption = 'Фигура 9. Потребителски профил и лична активност'
    Description = 'Изобразен е профилният екран на потребител, съдържащ основни лични данни, роля, принадлежност към клас и списък с публикувана активност. Този интерфейс показва персонализирания характер на системата и връзката между профила и създаденото съдържание.'
  },
  @{
    Path = 'c:\Users\dimic\Desktop\Screenshotsdsk\Screenshot 2026-04-15 192705.png'
    Caption = 'Фигура 10. Административен панел'
    Description = 'На изображението е представен административният панел, чрез който се управляват потребителите, публикациите и ролите в системата. Екранът визуализира статистическа информация и инструменти за контрол, което подчертава административния слой на приложението.'
  }
)

$word = $null
$document = $null

try {
  $word = New-Object -ComObject Word.Application
  $word.Visible = $false
  $word.DisplayAlerts = 0

  $document = $word.Documents.Open($resolved)

  $startHeading = Find-HeadingRange -Document $document -Pattern '9.4'
  if ($null -eq $startHeading) {
    throw 'Не беше намерено заглавието 9.4 в документа.'
  }

  $endHeading = Find-HeadingRange -Document $document -Pattern '9.5' -StartAt $startHeading.End
  if ($null -eq $endHeading) {
    throw 'Не беше намерено заглавието 9.5 в документа.'
  }

  $contentRange = $document.Range($startHeading.End, $endHeading.Start)
  $contentRange.Text = ''

  $insertPos = $startHeading.End

  Append-Paragraph -Document $document -InsertPos ([ref]$insertPos) -Text 'В настоящото приложение са включени екранни снимки от потребителския интерфейс на разработената платформа. Те илюстрират основните изгледи на системата и подпомагат визуалното представяне на реализираните функционалности.' -Alignment 3 -Bold $false -Italic $false -Size 12 -FirstLineIndent 36 -SpaceAfter 8

  foreach ($screen in $screens) {
    Append-Image -Document $document -InsertPos ([ref]$insertPos) -ImagePath $screen.Path -MaxWidth 430
    Append-Paragraph -Document $document -InsertPos ([ref]$insertPos) -Text $screen.Caption -Alignment 1 -Bold $false -Italic $true -Size 11 -FirstLineIndent 0 -SpaceAfter 6
    Append-Paragraph -Document $document -InsertPos ([ref]$insertPos) -Text $screen.Description -Alignment 3 -Bold $false -Italic $false -Size 12 -FirstLineIndent 36 -SpaceAfter 12
  }

  $document.Save()

  Write-Output "Updated document: $resolved"
  Write-Output "Backup created: $backupPath"
}
finally {
  if ($document -ne $null) {
    $document.Close()
  }
  if ($word -ne $null) {
    $word.Quit()
  }
}
