param(
  [Parameter(Mandatory = $true)]
  [string]$DocumentPath
)

$ErrorActionPreference = "Stop"

function Find-HeadingParagraphByPrefix {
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
    if (($styleName -like "Heading 2") -or ($styleName -like "*Heading 2*") -or ($styleName -like "Heading 1") -or ($styleName -like "*Heading 1*") -or ($styleName -like "*2*")) {
      if ($text.StartsWith($Prefix)) {
        return $paragraph
      }
    }
  }

  throw "Could not find heading with prefix: $Prefix"
}

function Find-NextHeadingStart {
  param(
    [Parameter(Mandatory = $true)] $Document,
    [Parameter(Mandatory = $true)] [int]$AfterStart
  )

  foreach ($paragraph in $Document.Paragraphs) {
    if ($paragraph.Range.Start -le $AfterStart) { continue }

    $styleName = ""
    try {
      $styleName = [string]$paragraph.Range.Style.NameLocal
    } catch {
      $styleName = [string]$paragraph.Range.Style
    }

    if (($styleName -like "Heading 1") -or ($styleName -like "*Heading 1*") -or ($styleName -like "Heading 2") -or ($styleName -like "*Heading 2*")) {
      return $paragraph.Range.Start
    }
  }

  return $Document.Content.End
}

function Add-CenteredImageWithText {
  param(
    [Parameter(Mandatory = $true)] $Document,
    [Parameter(Mandatory = $true)] [int]$InsertAt,
    [Parameter(Mandatory = $true)] [string]$ImagePath,
    [Parameter(Mandatory = $true)] [string]$Caption,
    [Parameter(Mandatory = $true)] [string]$Description,
    [double]$WidthPoints = 380
  )

  $range = $Document.Range($InsertAt, $InsertAt)
  $range.InsertParagraphAfter()
  $range.Collapse(0)
  $range.InsertAfter(" ")
  $range.Collapse(0)

  $shape = $Document.InlineShapes.AddPicture($ImagePath, $false, $true, $range)
  $shape.LockAspectRatio = $true
  $shape.Width = $WidthPoints

  $imgParagraph = $shape.Range.Paragraphs.Item(1)
  $imgParagraph.Alignment = 1
  $imgParagraph.SpaceAfter = 6
  $imgParagraph.Range.InsertParagraphAfter()

  $captionRange = $Document.Range($imgParagraph.Range.End, $imgParagraph.Range.End)
  $captionRange.Text = $Caption
  $captionParagraph = $captionRange.Paragraphs.Item(1)
  $captionParagraph.Alignment = 1
  $captionParagraph.Range.Font.Name = "Times New Roman"
  $captionParagraph.Range.Font.Size = 12
  $captionParagraph.Range.Font.Italic = $true
  $captionParagraph.SpaceAfter = 6
  $captionParagraph.Range.InsertParagraphAfter()

  $descRange = $Document.Range($captionParagraph.Range.End, $captionParagraph.Range.End)
  $descRange.Text = $Description
  $descParagraph = $descRange.Paragraphs.Item(1)
  $descParagraph.Alignment = 3
  $descParagraph.Range.Font.Name = "Times New Roman"
  $descParagraph.Range.Font.Size = 12
  $descParagraph.Range.Font.Italic = $false
  $descParagraph.SpaceAfter = 12
  $descParagraph.Range.InsertParagraphAfter()
}

$resolvedPath = (Resolve-Path -LiteralPath $DocumentPath).Path
$dir = Split-Path -Parent $resolvedPath
$baseName = [System.IO.Path]::GetFileNameWithoutExtension($resolvedPath)
$extension = [System.IO.Path]::GetExtension($resolvedPath)
$backupPath = Join-Path $dir ($baseName + " - BACKUP before distributing screenshots" + $extension)

$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$screens = @(
  @{
    Heading = "5.1"
    Image = "c:\Users\dimic\Desktop\Screenshotsdsk\Screenshot 2026-04-15 192213.png"
    Caption = "Фигура 7. Основна страница с публикации и филтри"
    Description = "На изображението е показана началната страница на платформата, в която се визуализират новини и събития, както и страничен панел с филтри по категории. Този екран демонстрира основния информационен поток и организацията на съдържанието за крайния потребител."
  },
  @{
    Heading = "5.2"
    Image = "c:\Users\dimic\Desktop\Screenshotsdsk\Screenshot 2026-04-15 190622.png"
    Caption = "Фигура 8. Екран за вход в системата"
    Description = "На изображението е представен екранът за вход и регистрация, чрез който потребителите достъпват платформата чрез имейл и парола. Интерфейсът е структуриран ясно и осигурява бърз достъп до основната функционалност по автентикация."
  },
  @{
    Heading = "5.4"
    Image = "c:\Users\dimic\Desktop\Screenshotsdsk\Screenshot 2026-04-15 192600.png"
    Caption = "Фигура 9. Потребителски профил и лична активност"
    Description = "Изобразен е профилният екран на потребител, съдържащ основни лични данни, роля, принадлежност към клас и списък с публикувана активност. Този интерфейс показва персонализирания характер на системата и връзката между профила и създаденото съдържание."
  },
  @{
    Heading = "5.5"
    Image = "c:\Users\dimic\Desktop\Screenshotsdsk\Screenshot 2026-04-15 192705.png"
    Caption = "Фигура 10. Административен панел"
    Description = "На изображението е представен административният панел, чрез който се управляват потребителите, публикациите и ролите в системата. Екранът визуализира статистическа информация и инструменти за контрол, което подчертава административния слой на приложението."
  }
)

Copy-Item -LiteralPath $resolvedPath -Destination $backupPath -Force

$word = New-Object -ComObject Word.Application
$word.Visible = $false
$word.DisplayAlerts = 0

try {
  $document = $word.Documents.Open($resolvedPath, $false, $false)

  foreach ($item in $screens) {
    $headingParagraph = Find-HeadingParagraphByPrefix -Document $document -Prefix $item.Heading
    $insertAt = $headingParagraph.Range.End
    Add-CenteredImageWithText -Document $document -InsertAt $insertAt -ImagePath $item.Image -Caption $item.Caption -Description $item.Description
  }

  $section94 = Find-HeadingParagraphByPrefix -Document $document -Prefix "9.4"
  $nextStart = Find-NextHeadingStart -Document $document -AfterStart $section94.Range.Start
  $contentRange = $document.Range($section94.Range.End, $nextStart)
  $contentRange.Text = "Скрийншотите на потребителския интерфейс са разпределени в основния текст на дипломния проект към съответните подраздели, в които се анализират екраните за вход, начална страница, потребителски профил и административен панел."
  $contentRange.Paragraphs.Item(1).Alignment = 3
  $contentRange.Paragraphs.Item(1).Range.Font.Name = "Times New Roman"
  $contentRange.Paragraphs.Item(1).Range.Font.Size = 12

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
