# Changelog fragments

Add one file per change: `changelog.d/<slug>.<added|changed|removed|fixed|security>.md`, holding one or more bullets that start with `- `. A push that changes source code needs one.

The slug is lower-case letters, digits and `-`. The changelog gate refuses any other character, so write a version number as `0-93`, not `0.93`.
