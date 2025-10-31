#include "DataStorage.h"

std::vector<Object*> DataStorage::objects;

void DataStorage::addObject(Object* object) {
    objects.push_back(object);
}
