/**
 * Субъект экранов модуля `profile`: кто смотрит — по нему решается, чей
 * профиль открыт без `userId` и свой ли он; в контексте канала — `subject`.
 */
export type ProfileSubject = { readonly uuid: string };
