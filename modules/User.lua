---@meta Ox.User

local Class = require 'Ox.Class'
local RemoteClassConsumer = require 'Ox.RemoteClassConsumer'

---@class UserBan
---@field user_id integer
---@field reason? string
---@field banned_at integer
---@field expires_at? integer

---@class User : RemoteClassConsumer
---@field connect fun(): User
---@field fromId fun(id: string | number): User
---@field id number
---@field license string
---@field set fun(self: User, key: string, value: unknown): boolean
---@field get fun(self: User, ...: string): { [string]: unknown }
---@field isBanned fun(self: User): boolean
---@field getBans fun(self: User, filter?: 'all' | 'active' | number) => UserBan[];
---@field ban fun(self: User, duration?: string, reason?: string)
---@field unban fun(self: User): boolean
local User = Class('User', RemoteClassConsumer)
User.resource = 'ox_lib'

return User
