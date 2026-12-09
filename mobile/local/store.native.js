import {openDatabaseAsync} from 'expo-sqlite';
import {sqliteRepository} from './repository.mjs';

let repository;
export function getCatalogue() {
  repository ??= openDatabaseAsync('brickwatch-local.db').then(sqliteRepository)
    .catch(error=>{repository=null;throw error;});
  return repository;
}
