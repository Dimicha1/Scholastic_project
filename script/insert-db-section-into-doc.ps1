param(
  [Parameter(Mandatory = $true)]
  [string]$DocumentPath
)

$ErrorActionPreference = "Stop"

function Find-Range {
  param(
    [object]$Document,
    [string[]]$Patterns,
    [int]$StartAt = 0
  )

  foreach ($pattern in $Patterns) {
    $range = $Document.Range($StartAt, $Document.Content.End)
    $find = $range.Find
    $find.ClearFormatting()
    $find.Text = $pattern
    $find.Forward = $true
    $find.Wrap = 0
    $find.MatchWildcards = $false
    if ($find.Execute()) {
      return $range
    }
  }

  return $null
}

function Add-NormalParagraph {
  param(
    [object]$Range,
    [string]$Text
  )

  $Range.InsertAfter($Text)
  $Range.InsertParagraphAfter() | Out-Null
  $Range.Collapse(0)
  $para = $Range.Paragraphs.Item($Range.Paragraphs.Count)
  $para.Range.Font.Name = "Times New Roman"
  $para.Range.Font.Size = 12
  $para.Range.Font.Bold = $false
  $para.Range.ParagraphFormat.Alignment = 3
  $para.Range.ParagraphFormat.FirstLineIndent = 36
  $para.Range.ParagraphFormat.SpaceAfter = 6
}

function Add-Subheading {
  param(
    [object]$Range,
    [string]$Text
  )

  $Range.InsertAfter($Text)
  $Range.InsertParagraphAfter() | Out-Null
  $Range.Collapse(0)
  $para = $Range.Paragraphs.Item($Range.Paragraphs.Count)
  $para.Range.Font.Name = "Times New Roman"
  $para.Range.Font.Size = 12
  $para.Range.Font.Bold = $true
  $para.Range.ParagraphFormat.Alignment = 0
  $para.Range.ParagraphFormat.FirstLineIndent = 0
  $para.Range.ParagraphFormat.SpaceAfter = 4
}

function Add-BulletLine {
  param(
    [object]$Range,
    [string]$Text
  )

  $Range.InsertAfter("• " + $Text)
  $Range.InsertParagraphAfter() | Out-Null
  $Range.Collapse(0)
  $para = $Range.Paragraphs.Item($Range.Paragraphs.Count)
  $para.Range.Font.Name = "Times New Roman"
  $para.Range.Font.Size = 12
  $para.Range.Font.Bold = $false
  $para.Range.ParagraphFormat.Alignment = 3
  $para.Range.ParagraphFormat.LeftIndent = 18
  $para.Range.ParagraphFormat.FirstLineIndent = -18
  $para.Range.ParagraphFormat.SpaceAfter = 0
}

$resolved = (Resolve-Path -LiteralPath $DocumentPath).Path
$directory = Split-Path -Parent $resolved
$baseName = [System.IO.Path]::GetFileNameWithoutExtension($resolved)
$backupPath = Join-Path $directory ($baseName + " - BACKUP before 4.2 DB section update.docx")

Copy-Item -LiteralPath $resolved -Destination $backupPath -Force

$word = $null
$document = $null

try {
  $word = New-Object -ComObject Word.Application
  $word.Visible = $false
  $word.DisplayAlerts = 0

  $document = $word.Documents.Open($resolved)

  $startRange = Find-Range -Document $document -Patterns @(
    "4.2. База данни – модели, таблици и връзки",
    "4.2 База данни – модели, таблици и връзки",
    "4.2. База данни - модели, таблици и връзки",
    "4.2 База данни - модели, таблици и връзки"
  )

  if ($null -eq $startRange) {
    throw "Не беше намерено заглавието на секция 4.2."
  }

  $endRange = Find-Range -Document $document -Patterns @(
    "4.3.",
    "4.3 "
  ) -StartAt $startRange.End

  if ($null -eq $endRange) {
    throw "Не беше намерено следващото заглавие 4.3."
  }

  $replaceRange = $document.Range($startRange.End, $endRange.Start)
  $replaceRange.Text = ""
  $insertRange = $document.Range($startRange.End, $startRange.End)

  Add-NormalParagraph -Range $insertRange -Text "Базата данни на платформата „School Digital Bulletin Board Platform“ е проектирана по релационен модел, при който информацията е организирана в логически свързани таблици. Основната цел на този модел е да осигури структурирано съхранение на данните, висока степен на консистентност и възможност за ясно разграничаване на ролите, съдържанието и взаимодействията в системата."
  Add-NormalParagraph -Range $insertRange -Text "В рамките на проекта са реализирани четири основни таблици – users, posts, comments и likes. Те покриват ядрото на функционалността на системата, като позволяват управление на потребителите, публикуване на съдържание, добавяне на коментари и регистриране на потребителска активност чрез харесвания."

  Add-Subheading -Range $insertRange -Text "Таблица users (Потребители)"
  Add-NormalParagraph -Range $insertRange -Text "Таблицата users съхранява информация за всички регистрирани потребители в платформата. Тя е основна за функционирането на системата, тъй като чрез нея се реализират автентикацията, идентификацията и разграничаването на правата според ролята на всеки потребител."
  Add-NormalParagraph -Range $insertRange -Text "В контекста на училищната платформа тази таблица позволява ясно разграничаване между ученици, учители и администратори, което е в основата на ролево-базирания контрол на достъпа."
  Add-BulletLine -Range $insertRange -Text "id – уникален идентификатор на потребителя (Primary Key)."
  Add-BulletLine -Range $insertRange -Text "name – съхранява името на потребителя."
  Add-BulletLine -Range $insertRange -Text "email – съдържа електронната поща, използвана за вход в системата."
  Add-BulletLine -Range $insertRange -Text "password_hash – съхранява хеширана стойност на паролата с цел сигурност."
  Add-BulletLine -Range $insertRange -Text "role – определя ролята на потребителя в системата: student, teacher или admin."
  Add-BulletLine -Range $insertRange -Text "class – указва класа на потребителя, когато той е ученик."
  Add-BulletLine -Range $insertRange -Text "avatar_url – съдържа адрес или път до профилната снимка на потребителя."
  Add-BulletLine -Range $insertRange -Text "created_at – съхранява датата и часа на създаване на профила."
  Add-NormalParagraph -Range $insertRange -Text "Таблицата users има връзка тип One-to-Many с таблицата posts, тъй като един потребител може да създаде множество публикации. Освен това тя има връзка тип One-to-Many с таблиците comments и likes, защото всеки потребител може да публикува множество коментари и да поставя множество харесвания."

  Add-Subheading -Range $insertRange -Text "Таблица posts (Публикации)"
  Add-NormalParagraph -Range $insertRange -Text "Таблицата posts е основната таблица за съдържанието в системата. В нея се съхраняват всички публикации, съобщения, новини и събития, които се визуализират в цифровото училищно табло."
  Add-NormalParagraph -Range $insertRange -Text "Нейната структура е разширена така, че да поддържа различни категории съдържание, файлови приложения, времева валидност и ограничения за видимост. Това позволява платформата да обслужва както общоучилищни съобщения, така и публикации, предназначени само за определен клас или конкретна група потребители."
  Add-BulletLine -Range $insertRange -Text "id – уникален идентификатор на публикацията (Primary Key)."
  Add-BulletLine -Range $insertRange -Text "title – съхранява заглавието на публикацията."
  Add-BulletLine -Range $insertRange -Text "content – съдържа основния текст на публикацията."
  Add-BulletLine -Range $insertRange -Text "author_id – идентификатор на автора на публикацията (Foreign Key към users.id)."
  Add-BulletLine -Range $insertRange -Text "category – определя категорията на публикацията."
  Add-BulletLine -Range $insertRange -Text "tags – съдържа ключови думи или етикети за по-лесно търсене и филтриране."
  Add-BulletLine -Range $insertRange -Text "attached_file – съхранява информация за прикачен файл към публикацията."
  Add-BulletLine -Range $insertRange -Text "visibility_scope – определя обхвата на видимост на публикацията."
  Add-BulletLine -Range $insertRange -Text "target_class – указва към кой клас е насочена публикацията, когато е приложимо."
  Add-BulletLine -Range $insertRange -Text "valid_until – съхранява крайна дата на валидност на публикацията."
  Add-BulletLine -Range $insertRange -Text "is_approved – показва дали публикацията е одобрена за публикуване."
  Add-BulletLine -Range $insertRange -Text "event_date – съдържа дата на събитие, ако публикацията е свързана със събитие."
  Add-BulletLine -Range $insertRange -Text "event_time – съдържа час на събитието."
  Add-BulletLine -Range $insertRange -Text "event_location – указва мястото на провеждане на събитието."
  Add-NormalParagraph -Range $insertRange -Text "Таблицата posts е свързана с users чрез връзка тип Many-to-One, тъй като много публикации могат да принадлежат на един автор. Тя има и връзка тип One-to-Many с таблиците comments и likes, защото към една публикация могат да бъдат добавени множество коментари и харесвания."

  Add-Subheading -Range $insertRange -Text "Таблица comments (Коментари)"
  Add-NormalParagraph -Range $insertRange -Text "Таблицата comments съхранява коментарите на потребителите към публикациите. Тя осигурява възможност за интеракция и обратна връзка, което превръща платформата не само в средство за публикуване на информация, но и в комуникационна среда."
  Add-NormalParagraph -Range $insertRange -Text "Чрез тази таблица се реализира дискусионен елемент към всяка публикация, като се поддържа връзка както с автора на коментара, така и с конкретната публикация, към която той принадлежи."
  Add-BulletLine -Range $insertRange -Text "id – уникален идентификатор на коментара (Primary Key)."
  Add-BulletLine -Range $insertRange -Text "content – съдържа текста на коментара."
  Add-BulletLine -Range $insertRange -Text "user_id – идентификатор на потребителя, който е създал коментара (Foreign Key към users.id)."
  Add-BulletLine -Range $insertRange -Text "post_id – идентификатор на публикацията, към която принадлежи коментарът (Foreign Key към posts.id)."
  Add-BulletLine -Range $insertRange -Text "created_at – съхранява датата и часа на публикуване на коментара."
  Add-NormalParagraph -Range $insertRange -Text "Таблицата comments има връзка тип Many-to-One към users, тъй като много коментари могат да бъдат написани от един потребител. Тя има и връзка тип Many-to-One към posts, защото много коментари могат да принадлежат към една публикация."

  Add-Subheading -Range $insertRange -Text "Таблица likes (Харесвания)"
  Add-NormalParagraph -Range $insertRange -Text "Таблицата likes съхранява информация за харесванията, които потребителите поставят върху публикации. Тя изпълнява ролята на междинна таблица, чрез която се реализира механизъм за взаимодействие и оценка на съдържанието."
  Add-NormalParagraph -Range $insertRange -Text "Наличието на тази таблица позволява да се проследява кои публикации предизвикват най-голяма активност и да се поддържа нормализирана структура на данните, без дублиране на стойности."
  Add-BulletLine -Range $insertRange -Text "id – уникален идентификатор на харесването (Primary Key)."
  Add-BulletLine -Range $insertRange -Text "user_id – идентификатор на потребителя, който е поставил харесване (Foreign Key към users.id)."
  Add-BulletLine -Range $insertRange -Text "post_id – идентификатор на публикацията, която е харесана (Foreign Key към posts.id)."
  Add-NormalParagraph -Range $insertRange -Text "Таблицата likes има връзка тип Many-to-One към users, тъй като един потребител може да хареса множество публикации. Същевременно тя има връзка тип Many-to-One към posts, защото една публикация може да бъде харесана от множество различни потребители."

  Add-NormalParagraph -Range $insertRange -Text "Между таблиците в базата данни съществуват ясно дефинирани релации, които осигуряват логическа последователност и целостта на информацията. Таблицата users е централна за системата, тъй като е свързана с posts, comments и likes, а таблицата posts играе ролята на основен информационен обект, към който се прикрепят коментари и харесвания."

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
