#!/usr/bin/env bash
# Ф8: мутации проводки сборки (u7-app.ts), которые после Ф7 держат только тесты бота.
# Запуск из корня копии дерева: bash <путь>/assembly-wiring.sh — печатает число упавших тестов на каждую мутацию (0 — защита потеряна).
set -u
F=runners/assembly/src/u7-app.ts
ORIG=$(mktemp)
cp "$F" "$ORIG"
trap 'cp "$ORIG" "$F"; rm -f "$ORIG"' EXIT
m() {
  cp "$ORIG" "$F"
  sed -i "$1" "$F"
  if cmp -s "$ORIG" "$F"; then echo "$2: мутация не применилась"; return; fi
  fails=$(CI=true timeout 600 bun test ./runners/u7-bot ./runners/assembly 2>&1 | grep -c '^(fail)')
  echo "$2: падает $fails"
}
m 's/new CourseJsonRepo(`${dbDir}\/${DATA_FILES.course}`)/new CourseJsonRepo(`${dbDir}\/${DATA_FILES.user}`)/' course
m 's/new LessonJsonRepo(`${dbDir}\/${DATA_FILES.lesson}`)/new LessonJsonRepo(`${dbDir}\/${DATA_FILES.review}`)/' lesson
m 's/new StepJsonRepo(`${dbDir}\/${DATA_FILES.step}`)/new StepJsonRepo(`${dbDir}\/${DATA_FILES.student}`)/' step
m 's/`${dbDir}\/${DATA_FILES.questionnaire}`/`${dbDir}\/${DATA_FILES.user}`/' questionnaire
m "s/DATA_FILES\['group-participant'\]/DATA_FILES.stream/" group-participant
m "s/DATA_FILES\['stream-numerator'\]/DATA_FILES.module/" stream-numerator
m 's/new ReviewJsonRepo(`${dbDir}\/${DATA_FILES.review}`)/new ReviewJsonRepo(`${dbDir}\/${DATA_FILES.user}`)/' review
m 's/^\(\s*\)school.studentGroup.inviteUrl,$/\1[],/' inviteUrl
