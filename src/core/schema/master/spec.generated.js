// 자동 생성 파일. 손으로 고치지 말 것. 갱신: node tools/update-schema.mjs build
// 원본: https://gist.github.com/naver-searchad/186ca42e1e8596b0e3dcf74e3a86c04f
// 리비전: 8f5aed7a (2026-07-16T02:41:38Z), 가져온 날: 2026-10-15
export const MASTER_SPEC_META = {
  "source": "https://gist.github.com/naver-searchad/186ca42e1e8596b0e3dcf74e3a86c04f",
  "file": "master-reports-spec.md",
  "fetched_at": "2026-10-15",
  "gist_updated_at": "2026-08-13T04:13:46Z",
  "latest_revision": "8f5aed7a",
  "latest_revision_at": "2026-07-16T02:41:38Z",
  "note": "스키마 원본 스냅샷. 갱신은 tools/update-schema (구현 예정) 로만 하고 손으로 고치지 않는다."
};

export const MASTER_SPEC = {
  "Campaign": {
    "key": "Campaign",
    "title": "Campaign Master",
    "fields": [
      {
        "no": 1,
        "name": "Customer ID",
        "type": "int",
        "maxLength": null,
        "desc": "Customer ID"
      },
      {
        "no": 2,
        "name": "Campaign ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Campaign ID"
      },
      {
        "no": 3,
        "name": "Campaign Name",
        "type": "string",
        "maxLength": 256,
        "desc": "The maximum number of characters allowed (regardless of character types) is 30 Korean Hangul, alphanumeric characters can be used."
      },
      {
        "no": 4,
        "name": "Campaign Type",
        "type": "int",
        "maxLength": null,
        "desc": "The type for the campaign. - 1: WEB SITE - 2: NAVER Shopping Ad - 3: POWER CONTENTS - 4: Brand/New Product - 6: Local SMB Ad"
      },
      {
        "no": 5,
        "name": "Delivery Method",
        "type": "int",
        "maxLength": null,
        "desc": "- 1: Accelerated - 2: Standard"
      },
      {
        "no": 6,
        "name": "Using Period",
        "type": "int",
        "maxLength": null,
        "desc": "- 0: not used - 1: used"
      },
      {
        "no": 7,
        "name": "Period Start Date",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which the campaign starts(ISO8601)"
      },
      {
        "no": 8,
        "name": "Period End Date",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which the campaign ends(ISO8601)"
      },
      {
        "no": 9,
        "name": "regTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which information was created(ISO8601)"
      },
      {
        "no": 10,
        "name": "delTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which the campaign was deleted(ISO8601)"
      },
      {
        "no": 11,
        "name": "ON/OFF",
        "type": "int",
        "maxLength": null,
        "desc": "- 0: ON - 1: OFF"
      },
      {
        "no": 12,
        "name": "Shared Budget ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Share Budget ID"
      }
    ]
  },
  "CampaignBudget": {
    "key": "CampaignBudget",
    "title": "Campaign Budget Master",
    "fields": [
      {
        "no": 1,
        "name": "Customer ID",
        "type": "int",
        "maxLength": null,
        "desc": "Customer ID"
      },
      {
        "no": 2,
        "name": "Campaign ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Campaign ID"
      },
      {
        "no": 3,
        "name": "Using daily budget",
        "type": "int",
        "maxLength": null,
        "desc": "- 0: not used - 1: used"
      },
      {
        "no": 4,
        "name": "Daily Budget",
        "type": "int",
        "maxLength": null,
        "desc": "Korean Won(KRW)"
      },
      {
        "no": 5,
        "name": "regTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which information was created(ISO8601)"
      },
      {
        "no": 6,
        "name": "delTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which the campaign was deleted(ISO8601)"
      }
    ]
  },
  "BusinessChannel": {
    "key": "BusinessChannel",
    "title": "Biz Channel Master",
    "fields": [
      {
        "no": 1,
        "name": "Customer ID",
        "type": "int",
        "maxLength": null,
        "desc": "Customer ID"
      },
      {
        "no": 2,
        "name": "Name",
        "type": "string",
        "maxLength": 256,
        "desc": "channel name"
      },
      {
        "no": 3,
        "name": "Business Channel Id",
        "type": "string",
        "maxLength": 31,
        "desc": "Business Channel Id"
      },
      {
        "no": 4,
        "name": "Business Channel Type",
        "type": "int",
        "maxLength": null,
        "desc": "- 1: Web Site - 2: Phone - 3: Address - 4: \"NAVER Booking\" Service - 5: \"NAVER TALK\" service - 6: NAVER Shopping - 7 : NAVER BLOG - 8 : Place Ad - 9 : Catalog Ad - 10 : NAVER TV - 11 : Brand store - 12 : NAVER Shopping Brand"
      },
      {
        "no": 5,
        "name": "Channel Contents",
        "type": "string",
        "maxLength": 1024,
        "desc": "short information by channel type. 1: Site URL 2: Phone Number 3: Address 4: \"NAVER Booking\" Site URL 5: \"NAVER Talk\" URL 6: Shopping Mall ID, Shopping Mall URL 7: Contents Url 8: SiteName 9: Catalog ID 10: Channel ID 11: SShopping Mall ID, Shopping Mall URL 12: Shopping Mall ID, Shopping Mall URL"
      },
      {
        "no": 6,
        "name": "PC Inspect Status",
        "type": "int",
        "maxLength": null,
        "desc": "- 10: UNDER_REVIEW - 20: APPROVED - 30: LIMITED_APPROVED - 40: PENDING"
      },
      {
        "no": 7,
        "name": "Mobile Inspect Status",
        "type": "int",
        "maxLength": null,
        "desc": "- 10: UNDER_REVIEW - 20: APPROVED - 30: LIMITED_APPROVED - 40: PENDING"
      },
      {
        "no": 8,
        "name": "regTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which information was created(ISO8601)"
      },
      {
        "no": 9,
        "name": "delTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which the campaign was deleted(ISO8601)"
      }
    ]
  },
  "Adgroup": {
    "key": "Adgroup",
    "title": "Ad group Master",
    "fields": [
      {
        "no": 1,
        "name": "Customer ID",
        "type": "int",
        "maxLength": null,
        "desc": "Customer ID"
      },
      {
        "no": 2,
        "name": "Ad Group ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Ad Group ID"
      },
      {
        "no": 3,
        "name": "Campaign ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Campaign(which has this Ad Group) ID"
      },
      {
        "no": 4,
        "name": "Ad Group Name",
        "type": "string",
        "maxLength": 256,
        "desc": "The maximum number of characters allowed (regardless of character types) is 30 Korean Hangul, alphanumeric characters can be used."
      },
      {
        "no": 5,
        "name": "Ad Group Bid amount",
        "type": "int",
        "maxLength": null,
        "desc": "Korean Won(KRW), from 70 to 100,000"
      },
      {
        "no": 6,
        "name": "ON/OFF",
        "type": "int",
        "maxLength": null,
        "desc": "- 0: ON - 1: OFF"
      },
      {
        "no": 7,
        "name": "Using contents network bid",
        "type": "int",
        "maxLength": null,
        "desc": "- 0: not used - 1: used"
      },
      {
        "no": 8,
        "name": "Contents network bid",
        "type": "int",
        "maxLength": null,
        "desc": "Korean Won(KRW) For the minimum and maximum prices according to the [AdGroup Type], please refer to the product-specific advertisement management section of the link below. https://saedu.naver.com/help/faq/ncc/index.nhn"
      },
      {
        "no": 9,
        "name": "PC network bidding weight",
        "type": "int",
        "maxLength": null,
        "desc": "percent, from 10 to 500"
      },
      {
        "no": 10,
        "name": "Mobile network bidding weight",
        "type": "int",
        "maxLength": null,
        "desc": "percent, from 10 to 500"
      },
      {
        "no": 11,
        "name": "Business Channel Id(Mobile)",
        "type": "string",
        "maxLength": 31,
        "desc": "The unique ID of the Mobile business channel containing this ad group"
      },
      {
        "no": 12,
        "name": "Business Channel Id(PC)",
        "type": "string",
        "maxLength": 31,
        "desc": "The unique ID of the PC business channel containing this ad group"
      },
      {
        "no": 13,
        "name": "regTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which information was created(ISO8601)"
      },
      {
        "no": 14,
        "name": "delTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which the campaign was deleted(ISO8601)"
      },
      {
        "no": 15,
        "name": "Content Type",
        "type": "string",
        "maxLength": 32,
        "desc": "Content type information. Only if the campaign type is 3. - INFORMATION : Contents Ad Type is Information Type. - PRODUCT : Contents Ad Type is Product Type."
      },
      {
        "no": 16,
        "name": "AdGroup Type",
        "type": "int",
        "maxLength": null,
        "desc": "- 1: NAVER PowerLink - 2: NAVER Shopping Product Ad - 3: NAVER PowerContents Information - 4: NAVER PowerContents Product - 5: NAVER Brand SearchAd - 6: Local SMB Ad - 7: NAVER Catalog Ad - 8: NAVER Brand SearchAd Brand Zone - 9: NAVER Brand Shopping SearchAd - 10 Place ad -11: New product search ad -12: DOOH"
      },
      {
        "no": 17,
        "name": "Shared Budget ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Share Budget ID"
      },
      {
        "no": 18,
        "name": "Using Expanded Search",
        "type": "int",
        "maxLength": null,
        "desc": "- 0: not used - 1: used"
      },
      {
        "no": 19,
        "name": "Using Ai Ads",
        "type": "int",
        "maxLength": null,
        "desc": "- 0: not used - 1: used"
      }
    ]
  },
  "AdgroupBudget": {
    "key": "AdgroupBudget",
    "title": "Ad group Budget Master",
    "fields": [
      {
        "no": 1,
        "name": "Customer ID",
        "type": "int",
        "maxLength": null,
        "desc": "Customer ID"
      },
      {
        "no": 2,
        "name": "Ad Group ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Ad Group ID"
      },
      {
        "no": 3,
        "name": "Using Daily Budget",
        "type": "int",
        "maxLength": null,
        "desc": "- 0: not used - 1: used"
      },
      {
        "no": 4,
        "name": "Daily Budget",
        "type": "int",
        "maxLength": null,
        "desc": "Korean Won(KRW)"
      },
      {
        "no": 5,
        "name": "regTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which information was created(ISO8601)"
      },
      {
        "no": 6,
        "name": "delTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which the campaign was deleted(ISO8601)"
      },
      {
        "no": 7,
        "name": "Expanded Search Budget Ratio",
        "type": "int",
        "maxLength": null,
        "desc": "percent, from 1 to 100"
      }
    ]
  },
  "Keyword": {
    "key": "Keyword",
    "title": "Ad Keyword Master",
    "fields": [
      {
        "no": 1,
        "name": "Customer ID",
        "type": "int",
        "maxLength": null,
        "desc": "Customer ID"
      },
      {
        "no": 2,
        "name": "Ad Group ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Ad Group ID"
      },
      {
        "no": 3,
        "name": "Ad Keyword ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Ad Keyword ID"
      },
      {
        "no": 4,
        "name": "Ad Keyword",
        "type": "string",
        "maxLength": 300,
        "desc": "Ad Keyword. The maximum number of characters allowed (regardless of character types) is 25. Korean Hangul, alphanumeric characters, and special characters (# . & - +) can be used."
      },
      {
        "no": 5,
        "name": "Ad Keyword Bid Amount",
        "type": "int",
        "maxLength": null,
        "desc": "Korean Won(KRW) For the minimum and maximum prices according to the [AD keyword type], please refer to the product-specific advertisement management section of the link below. https://saedu.naver.com/help/faq/ncc/index.nhn"
      },
      {
        "no": 6,
        "name": "landing URL(PC)",
        "type": "string",
        "maxLength": 1024,
        "desc": "Ad landing URL in PC Media(RFC 1738)"
      },
      {
        "no": 7,
        "name": "landing URL(Mobile)",
        "type": "string",
        "maxLength": 1024,
        "desc": "Ad landing URL in mobile Media(RFC 1738)"
      },
      {
        "no": 8,
        "name": "ON/OFF",
        "type": "int",
        "maxLength": null,
        "desc": "- 0: ON - 1: off"
      },
      {
        "no": 9,
        "name": "Ad Keyword Inspect Status",
        "type": "int",
        "maxLength": null,
        "desc": "- 10: UNDER_REVIEW - 20: APPROVED - 30: LIMITED_APPROVED - 40: PENDING"
      },
      {
        "no": 10,
        "name": "Using Ad Group Bid Amount",
        "type": "int",
        "maxLength": null,
        "desc": "- 0: not used - 1: used"
      },
      {
        "no": 11,
        "name": "regTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which information was created(ISO8601)"
      },
      {
        "no": 12,
        "name": "delTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which the campaign was deleted(ISO8601)"
      },
      {
        "no": 13,
        "name": "Ad Keyword Type",
        "type": "int",
        "maxLength": null,
        "desc": "Ad Keyword Type. Ad keyword type is a returned value only in the Shopping SearchAd Brand type. - 0 : normal keyword - 1 : your brand keyword - 2 : other brand keyword"
      }
    ]
  },
  "Ad": {
    "key": "Ad",
    "title": "Powerlink Single Ad Master",
    "fields": [
      {
        "no": 1,
        "name": "Customer ID",
        "type": "int",
        "maxLength": null,
        "desc": "Customer ID"
      },
      {
        "no": 2,
        "name": "Ad Group ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Ad Group ID"
      },
      {
        "no": 3,
        "name": "Ad ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Ad Creative ID"
      },
      {
        "no": 4,
        "name": "Ad Creative Inspect Status",
        "type": "int",
        "maxLength": null,
        "desc": "- 10: UNDER_REVIEW - 20: APPROVED - 30: LIMITED_APPROVED - 40: PENDING"
      },
      {
        "no": 5,
        "name": "Subject",
        "type": "string",
        "maxLength": 256,
        "desc": "Title of Keyword ads. It appears as a hyperlink when a Keyword ad is exposed. The maximum number of characters allowed (regardless of character types) is 15. Korean Hangul, alphanumeric characters, and special characters (^ < >: \\t \\n \\r \\v) can be used."
      },
      {
        "no": 6,
        "name": "Description",
        "type": "string",
        "maxLength": 256,
        "desc": "Description of Keyword ads. It appears on the right part of Title when a Keyword ad is exposed. Maximum 45 characters from minimum 20 characters regardless of character types. Korean Hangul, alphanumeric characters, and special characters (^ < >: \\t \\n \\r \\v) can be used.Note that “<Keyword>\" strings are replaced by Keyword of the corresponding Keyword ad. The Keyword can be used up to three times. An error occurs when more than 3 times are repeated.The string length, in case of containing \"<Keyword>,\" is calculated after replacement is done."
      },
      {
        "no": 7,
        "name": "Landing URL(PC)",
        "type": "string",
        "maxLength": 1024,
        "desc": "Ad landing URL in PC Media(RFC 1738)"
      },
      {
        "no": 8,
        "name": "Landing URL(Mobile)",
        "type": "string",
        "maxLength": 1024,
        "desc": "Ad landing URL in mobile Media(RFC 1738)"
      },
      {
        "no": 9,
        "name": "ON/OFF",
        "type": "int",
        "maxLength": null,
        "desc": "- 0: ON - 1: OFF"
      },
      {
        "no": 10,
        "name": "regTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which information was created(ISO8601)"
      },
      {
        "no": 11,
        "name": "delTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which the campaign was deleted(ISO8601)"
      }
    ]
  },
  "AdExtension": {
    "key": "AdExtension",
    "title": "Ad Extension Master",
    "fields": [
      {
        "no": 1,
        "name": "Customer ID",
        "type": "int",
        "maxLength": null,
        "desc": "Customer ID"
      },
      {
        "no": 2,
        "name": "Ad Extension ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Ad Extension ID"
      },
      {
        "no": 3,
        "name": "Type",
        "type": "int",
        "maxLength": null,
        "desc": "- 1: PHONE - 2: Address - 3: \"NAVER Booking\" Service - 4: \"NAVER TALK\" service"
      },
      {
        "no": 4,
        "name": "Owner ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Ad Group ID or Campaign ID"
      },
      {
        "no": 5,
        "name": "Business channel ID(PC)",
        "type": "string",
        "maxLength": 31,
        "desc": "The unique ID of the PC business channel containing this ad group"
      },
      {
        "no": 6,
        "name": "Business channel ID(Mobile)",
        "type": "string",
        "maxLength": 31,
        "desc": "The unique ID of the Mobile business channel containing this ad group"
      },
      {
        "no": 7,
        "name": "Time Targeting(Monday)",
        "type": "int",
        "maxLength": null,
        "desc": "integer from 0 to 16777215. This value is up to from 0(00:00) at around 23 (23:59) on \"on/off\" condition values operator bit. ex)00:00~01:00 = 2^0 = 1, 09:00~10:00 = 2^9 = 512 Means all day if there were no value"
      },
      {
        "no": 8,
        "name": "Time Targeting(Tuesday)",
        "type": "int",
        "maxLength": null,
        "desc": "integer from 0 to 16777215. This value is up to from 0(00:00) at around 23 (23:59) on \"on/off\" condition values operator bit. ex)00:00~01:00 = 2^0 = 1, 09:00~10:00 = 2^9 = 512 Means all day if there were no value"
      },
      {
        "no": 9,
        "name": "Time Targeting(Wednesday)",
        "type": "int",
        "maxLength": null,
        "desc": "integer from 0 to 16777215. This value is up to from 0(00:00) at around 23 (23:59) on \"on/off\" condition values operator bit. ex)00:00~01:00 = 2^0 = 1, 09:00~10:00 = 2^9 = 512 Means all day if there were no value"
      },
      {
        "no": 10,
        "name": "Time Targeting(Thursday)",
        "type": "int",
        "maxLength": null,
        "desc": "integer from 0 to 16777215. This value is up to from 0(00:00) at around 23 (23:59) on \"on/off\" condition values operator bit. ex)00:00~01:00 = 2^0 = 1, 09:00~10:00 = 2^9 = 512 Means all day if there were no value"
      },
      {
        "no": 11,
        "name": "Time Targeting(Friday)",
        "type": "int",
        "maxLength": null,
        "desc": "integer from 0 to 16777215. This value is up to from 0(00:00) at around 23 (23:59) on \"on/off\" condition values operator bit. ex)00:00~01:00 = 2^0 = 1, 09:00~10:00 = 2^9 = 512 Means all day if there were no value"
      },
      {
        "no": 12,
        "name": "Time Targeting(Saturday)",
        "type": "int",
        "maxLength": null,
        "desc": "integer from 0 to 16777215. This value is up to from 0(00:00) at around 23 (23:59) on \"on/off\" condition values operator bit. ex)00:00~01:00 = 2^0 = 1, 09:00~10:00 = 2^9 = 512 Means all day if there were no value"
      },
      {
        "no": 13,
        "name": "Time Targeting(Sunday)",
        "type": "int",
        "maxLength": null,
        "desc": "integer from 0 to 16777215. This value is up to from 0(00:00) at around 23 (23:59) on \"on/off\" condition values operator bit. ex)00:00~01:00 = 2^0 = 1, 09:00~10:00 = 2^9 = 512 Means all day if there were no value"
      },
      {
        "no": 14,
        "name": "ON/OFF",
        "type": "int",
        "maxLength": null,
        "desc": "- 0: On - 1: Off"
      },
      {
        "no": 15,
        "name": "Ad Extension Inspect Status",
        "type": "int",
        "maxLength": null,
        "desc": "- 10: UNDER_REVIEW - 20: APPROVED - 30: LIMITED_APPROVED - 40: PENDING"
      },
      {
        "no": 16,
        "name": "regTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which information was created(ISO8601)"
      },
      {
        "no": 17,
        "name": "delTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which the campaign was deleted(ISO8601)"
      }
    ]
  },
  "Qi": {
    "key": "Qi",
    "title": "Quality index Master",
    "fields": [
      {
        "no": 1,
        "name": "Customer ID",
        "type": "int",
        "maxLength": null,
        "desc": "Customer ID"
      },
      {
        "no": 2,
        "name": "Ad Group ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Ad Group ID"
      },
      {
        "no": 3,
        "name": "Ad Keyword ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Ad Keyword ID"
      },
      {
        "no": 4,
        "name": "Ad Keyword",
        "type": "string",
        "maxLength": 300,
        "desc": "Ad Keyword"
      },
      {
        "no": 5,
        "name": "Quality Index",
        "type": "int",
        "maxLength": null,
        "desc": "1 to 7"
      }
    ]
  },
  "Label": {
    "key": "Label",
    "title": "Label Master",
    "fields": [
      {
        "no": 1,
        "name": "Customer ID",
        "type": "int",
        "maxLength": null,
        "desc": "Customer ID"
      },
      {
        "no": 2,
        "name": "Label ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Label ID(key Value)"
      },
      {
        "no": 3,
        "name": "Label name",
        "type": "string",
        "maxLength": 256,
        "desc": "Label name"
      },
      {
        "no": 4,
        "name": "regTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which information was created(ISO8601)"
      },
      {
        "no": 5,
        "name": "updateTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which information was updated(ISO8601)"
      }
    ]
  },
  "LabelRef": {
    "key": "LabelRef",
    "title": "Label setting Master",
    "fields": [
      {
        "no": 1,
        "name": "Customer ID",
        "type": "int",
        "maxLength": null,
        "desc": "Customer ID"
      },
      {
        "no": 2,
        "name": "Label ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Label ID(key Value)"
      },
      {
        "no": 3,
        "name": "Reference ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Reference Key Value(Ad group ID, Ad ID, Ad Keyword ID)"
      },
      {
        "no": 4,
        "name": "regTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which information was created(ISO8601)"
      },
      {
        "no": 5,
        "name": "updateTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which information was updated(ISO8601)"
      }
    ]
  },
  "Media": {
    "key": "Media",
    "title": "Ad media Master",
    "fields": [
      {
        "no": 1,
        "name": "Type",
        "type": "string",
        "maxLength": 20,
        "desc": "Media Type. - `media` : media type - `group` : group type"
      },
      {
        "no": 2,
        "name": "ID",
        "type": "int",
        "maxLength": null,
        "desc": "The unique ID of the same type media."
      },
      {
        "no": 3,
        "name": "Media name",
        "type": "string",
        "maxLength": 256,
        "desc": "Media name"
      },
      {
        "no": 4,
        "name": "URL",
        "type": "string",
        "maxLength": 1024,
        "desc": "Media URL"
      },
      {
        "no": 5,
        "name": "NAVER Ad Networks",
        "type": "boolean",
        "maxLength": null,
        "desc": "true: this Media belongs to \"NAVER Ad Networks\", false : this Media dose not belong to \"NAVER Ad Networks\""
      },
      {
        "no": 6,
        "name": "Portal Site",
        "type": "boolean",
        "maxLength": null,
        "desc": "true: this Media is a portal site, false : this Media isn't a portal site"
      },
      {
        "no": 7,
        "name": "PC Media",
        "type": "boolean",
        "maxLength": null,
        "desc": "true: This Media can be exposed by advertising sector is PC, false : This Media cannot be exposed by advertising sector is PC"
      },
      {
        "no": 8,
        "name": "Mobile Media",
        "type": "boolean",
        "maxLength": null,
        "desc": "This Media can be exposed by advertising sector is Mobile, false : This Media cannot be exposed by advertising sector is Mobile"
      },
      {
        "no": 9,
        "name": "Search Ad Networks",
        "type": "boolean",
        "maxLength": null,
        "desc": "true: this Media belongs to \"Search Ad Networks\", false : this Media dose not belong to \"Search Ad Networks\""
      },
      {
        "no": 10,
        "name": "Contents Ad Networks",
        "type": "boolean",
        "maxLength": null,
        "desc": "true: this Media belongs to \"Contents Ad Networks\", false : this Media dose not belong to \"Contents Ad Networks\""
      },
      {
        "no": 11,
        "name": "Group Id",
        "type": "int",
        "maxLength": null,
        "desc": "Superordinate group Id"
      },
      {
        "no": 12,
        "name": "Date of conclusion of a contract",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which information was created(ISO8601)"
      },
      {
        "no": 13,
        "name": "Date of revocation of a contract",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which information was created(ISO8601)"
      }
    ]
  },
  "Biz": {
    "key": "Biz",
    "title": "Business Code Master",
    "fields": [
      {
        "no": 1,
        "name": "ID",
        "type": "int",
        "maxLength": null,
        "desc": "Business ID"
      },
      {
        "no": 2,
        "name": "BusinessName",
        "type": "string",
        "maxLength": 100,
        "desc": "Business name"
      },
      {
        "no": 3,
        "name": "SuperBusinessId",
        "type": "int",
        "maxLength": null,
        "desc": "Superordinate business id"
      },
      {
        "no": 4,
        "name": "Level",
        "type": "int",
        "maxLength": null,
        "desc": "Category level"
      }
    ]
  },
  "SeasonalEvent": {
    "key": "SeasonalEvent",
    "title": "Seasonal event Master",
    "fields": [
      {
        "no": 1,
        "name": "ID",
        "type": "int",
        "maxLength": null,
        "desc": "Business ID"
      },
      {
        "no": 2,
        "name": "Event Name",
        "type": "string",
        "maxLength": 100,
        "desc": "Event Name"
      },
      {
        "no": 3,
        "name": "SuperEventId",
        "type": "int",
        "maxLength": null,
        "desc": "Superordinate seasonal event id"
      },
      {
        "no": 4,
        "name": "Level",
        "type": "int",
        "maxLength": null,
        "desc": "Category level"
      },
      {
        "no": 5,
        "name": "Related month information",
        "type": "string",
        "maxLength": 30,
        "desc": "Comma(,) delimitted, related month information. ex) 8,9,10,11"
      }
    ]
  },
  "ShoppingProduct": {
    "key": "ShoppingProduct",
    "title": "Shopping Online Store Product Master",
    "fields": [
      {
        "no": 1,
        "name": "Customer ID",
        "type": "int",
        "maxLength": null,
        "desc": "Customer ID"
      },
      {
        "no": 2,
        "name": "Ad Group ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Ad Group ID"
      },
      {
        "no": 3,
        "name": "Ad ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Ad Creative ID"
      },
      {
        "no": 4,
        "name": "Ad Creative Inspect Status",
        "type": "int",
        "maxLength": null,
        "desc": "- 10: UNDER_REVIEW - 20: APPROVED - 21: ELIGIBLE - 30: LIMITED_APPROVED - 40: PENDING"
      },
      {
        "no": 5,
        "name": "ON/OFF",
        "type": "int",
        "maxLength": null,
        "desc": "- 0: ON - 1: OFF"
      },
      {
        "no": 6,
        "name": "Ad Product Name",
        "type": "string",
        "maxLength": 256,
        "desc": "product name when ad is exposed."
      },
      {
        "no": 7,
        "name": "Ad Image URL",
        "type": "string",
        "maxLength": 256,
        "desc": "product image url when ad is exposed."
      },
      {
        "no": 8,
        "name": "Bid",
        "type": "int",
        "maxLength": null,
        "desc": "Korean Won(KRW), from 50 to 100,000"
      },
      {
        "no": 9,
        "name": "Using Ad Group Bid Amount",
        "type": "boolean",
        "maxLength": null,
        "desc": "- false: not used - true: used"
      },
      {
        "no": 10,
        "name": "Ad Link Status",
        "type": "int",
        "maxLength": null,
        "desc": "0: Disable. 1: Enable."
      },
      {
        "no": 11,
        "name": "regTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which information was created(ISO8601)"
      },
      {
        "no": 12,
        "name": "delTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which the campaign was deleted(ISO8601)"
      },
      {
        "no": 13,
        "name": "Product ID",
        "type": "string",
        "maxLength": 256,
        "desc": "Unique key of Shopping Product"
      },
      {
        "no": 14,
        "name": "Product ID Of Mall",
        "type": "string",
        "maxLength": 256,
        "desc": "Product Id of Mall"
      },
      {
        "no": 15,
        "name": "Product Name",
        "type": "string",
        "maxLength": 256,
        "desc": "Product name"
      },
      {
        "no": 16,
        "name": "Product Image URL",
        "type": "string",
        "maxLength": 256,
        "desc": "Product Image URL"
      },
      {
        "no": 17,
        "name": "PC Landing URL",
        "type": "string",
        "maxLength": 256,
        "desc": "Product landing page(PC)"
      },
      {
        "no": 18,
        "name": "Mobile Landing URL",
        "type": "string",
        "maxLength": 256,
        "desc": "Product landing page(Mobile)"
      },
      {
        "no": 19,
        "name": "Price",
        "type": "string",
        "maxLength": 256,
        "desc": "Low Price"
      },
      {
        "no": 20,
        "name": "Delivery Fee",
        "type": "string",
        "maxLength": 256,
        "desc": "delivery fee"
      },
      {
        "no": 21,
        "name": "NAVER Shopping Category Name 1",
        "type": "string",
        "maxLength": 256,
        "desc": "Category Name"
      },
      {
        "no": 22,
        "name": "NAVER Shopping Category Name 2",
        "type": "string",
        "maxLength": 256,
        "desc": "Category Name"
      },
      {
        "no": 23,
        "name": "NAVER Shopping Category Name 3",
        "type": "string",
        "maxLength": 256,
        "desc": "Category Name"
      },
      {
        "no": 24,
        "name": "NAVER Shopping Category Name 4",
        "type": "string",
        "maxLength": 256,
        "desc": "Category Name"
      },
      {
        "no": 25,
        "name": "NAVER Shopping Category ID 1",
        "type": "string",
        "maxLength": 256,
        "desc": "Category ID"
      },
      {
        "no": 26,
        "name": "NAVER Shopping Category ID 2",
        "type": "string",
        "maxLength": 256,
        "desc": "Category ID"
      },
      {
        "no": 27,
        "name": "NAVER Shopping Category ID 3",
        "type": "string",
        "maxLength": 256,
        "desc": "Category ID"
      },
      {
        "no": 28,
        "name": "NAVER Shopping Category ID 4",
        "type": "string",
        "maxLength": 256,
        "desc": "Category ID"
      },
      {
        "no": 29,
        "name": "Category Name of Mall",
        "type": "string",
        "maxLength": 256,
        "desc": "Category Name"
      }
    ]
  },
  "ContentsAd": {
    "key": "ContentsAd",
    "title": "PowerContents Ad Master",
    "fields": [
      {
        "no": 1,
        "name": "Customer ID",
        "type": "int",
        "maxLength": null,
        "desc": "Customer ID"
      },
      {
        "no": 2,
        "name": "Ad Group ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Ad Group ID"
      },
      {
        "no": 3,
        "name": "Ad ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Ad Creative ID"
      },
      {
        "no": 4,
        "name": "Ad Creative Inspect Status",
        "type": "int",
        "maxLength": null,
        "desc": "- 10: UNDER_REVIEW - 20: APPROVED - 30: LIMITED_APPROVED - 40: PENDING"
      },
      {
        "no": 5,
        "name": "Subject",
        "type": "string",
        "maxLength": 256,
        "desc": "Title of Keyword ads. It appears as a hyperlink when a Keyword ad is exposed. The maximum number of characters allowed (regardless of character types) is 15. Korean Hangul, alphanumeric characters, and special characters (^ < >: \\t \\n \\r \\v) can be used."
      },
      {
        "no": 6,
        "name": "Description",
        "type": "string",
        "maxLength": 256,
        "desc": "Description of Keyword ads. It appears on the right part of Title when a Keyword ad is exposed. Maximum 45 characters from minimum 20 characters regardless of character types. Korean Hangul, alphanumeric characters, and special characters (^ < >: \\t \\n \\r \\v) can be used.Note that “<Keyword>\" strings are replaced by Keyword of the corresponding Keyword ad. The Keyword can be used up to three times. An error occurs when more than 3 times are repeated.The string length, in case of containing \"<Keyword>,\" is calculated after replacement is done."
      },
      {
        "no": 7,
        "name": "Landing URL(PC)",
        "type": "string",
        "maxLength": 1024,
        "desc": "Ad landing URL in PC Media(RFC 1738)"
      },
      {
        "no": 8,
        "name": "Landing URL(Mobile)",
        "type": "string",
        "maxLength": 1024,
        "desc": "Ad landing URL in mobile Media(RFC 1738)"
      },
      {
        "no": 9,
        "name": "Image URL",
        "type": "string",
        "maxLength": 1024,
        "desc": "Contents image Url"
      },
      {
        "no": 10,
        "name": "Company Name",
        "type": "string",
        "maxLength": 128,
        "desc": "Company Name"
      },
      {
        "no": 11,
        "name": "Contents Issue Date",
        "type": "date",
        "maxLength": null,
        "desc": "the day of issue contents"
      },
      {
        "no": 12,
        "name": "Release Date",
        "type": "date",
        "maxLength": null,
        "desc": "the day of release contents"
      },
      {
        "no": 13,
        "name": "ON/OFF",
        "type": "int",
        "maxLength": null,
        "desc": "- 0: ON - 1: OFF"
      },
      {
        "no": 14,
        "name": "regTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which information was created(ISO8601)"
      },
      {
        "no": 15,
        "name": "delTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which the campaign was deleted(ISO8601)"
      }
    ]
  },
  "PlaceAd": {
    "key": "PlaceAd",
    "title": "Place Ad Master",
    "fields": [
      {
        "no": 1,
        "name": "Customer ID",
        "type": "int",
        "maxLength": null,
        "desc": "Customer ID"
      },
      {
        "no": 2,
        "name": "Ad Group ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Ad Group ID"
      },
      {
        "no": 3,
        "name": "Ad ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Ad Creative ID"
      },
      {
        "no": 4,
        "name": "Ad Creative Inspect Status",
        "type": "int",
        "maxLength": null,
        "desc": "- 10: UNDER_REVIEW - 20: APPROVED - 30: LIMITED_APPROVED - 40: PENDING"
      },
      {
        "no": 5,
        "name": "ON/OFF",
        "type": "int",
        "maxLength": null,
        "desc": "- 0: ON - 1: OFF"
      },
      {
        "no": 6,
        "name": "NAME",
        "type": "string",
        "maxLength": 256,
        "desc": "Ad Name"
      },
      {
        "no": 7,
        "name": "TITLE",
        "type": "string",
        "maxLength": 256,
        "desc": "Ad Creative Title"
      },
      {
        "no": 8,
        "name": "SUBTITLE",
        "type": "string",
        "maxLength": 256,
        "desc": "Ad Creative subTitle"
      },
      {
        "no": 9,
        "name": "Ad Image URL",
        "type": "string",
        "maxLength": 256,
        "desc": "Ad Creative image URL"
      },
      {
        "no": 10,
        "name": "regTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which information was created(ISO8601)"
      },
      {
        "no": 11,
        "name": "delTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which the campaign was deleted(ISO8601)"
      }
    ]
  },
  "CatalogAd": {
    "key": "CatalogAd",
    "title": "Shopping Catalog Product Master",
    "fields": [
      {
        "no": 1,
        "name": "Customer ID",
        "type": "int",
        "maxLength": null,
        "desc": "Customer ID"
      },
      {
        "no": 2,
        "name": "Ad Group ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Ad Group ID"
      },
      {
        "no": 3,
        "name": "Ad ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Ad Creative ID"
      },
      {
        "no": 4,
        "name": "Ad Creative Inspect Status",
        "type": "int",
        "maxLength": null,
        "desc": "- 10: UNDER_REVIEW - 20: APPROVED - 30: LIMITED_APPROVED - 40: PENDING"
      },
      {
        "no": 5,
        "name": "ON/OFF",
        "type": "int",
        "maxLength": null,
        "desc": "- 0: ON - 1: OFF"
      },
      {
        "no": 6,
        "name": "Bid",
        "type": "int",
        "maxLength": null,
        "desc": "Korean Won(KRW), from 50 to 100,000"
      },
      {
        "no": 7,
        "name": "Using Ad Group Bid Amount",
        "type": "boolean",
        "maxLength": null,
        "desc": "- false: not used - true: used"
      },
      {
        "no": 8,
        "name": "Ad Link Status",
        "type": "int",
        "maxLength": null,
        "desc": "0: Disable 1: Enable"
      },
      {
        "no": 9,
        "name": "regTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which information was created(ISO8601)"
      },
      {
        "no": 10,
        "name": "delTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which the campaign was deleted(ISO8601)"
      },
      {
        "no": 11,
        "name": "Product ID",
        "type": "string",
        "maxLength": 256,
        "desc": "Unique key of Shopping Product"
      },
      {
        "no": 12,
        "name": "Product Name",
        "type": "string",
        "maxLength": 256,
        "desc": "Product name"
      },
      {
        "no": 13,
        "name": "Product Title",
        "type": "string",
        "maxLength": 256,
        "desc": "Product name"
      },
      {
        "no": 14,
        "name": "Brand",
        "type": "string",
        "maxLength": 256,
        "desc": "Brand Name"
      },
      {
        "no": 15,
        "name": "Maker",
        "type": "string",
        "maxLength": 256,
        "desc": "Maker Name"
      },
      {
        "no": 16,
        "name": "openDate",
        "type": "string",
        "maxLength": 256,
        "desc": "open date"
      },
      {
        "no": 17,
        "name": "Product Image URL",
        "type": "string",
        "maxLength": 256,
        "desc": "Product Image URL"
      },
      {
        "no": 18,
        "name": "PC Landing URL",
        "type": "string",
        "maxLength": 256,
        "desc": "Product landing page(PC)"
      },
      {
        "no": 19,
        "name": "Lowest Price",
        "type": "string",
        "maxLength": 256,
        "desc": "Low Price"
      },
      {
        "no": 20,
        "name": "mallCount",
        "type": "int",
        "maxLength": null,
        "desc": "number of registed mall"
      },
      {
        "no": 21,
        "name": "reviewCount",
        "type": "int",
        "maxLength": null,
        "desc": "number of review"
      },
      {
        "no": 22,
        "name": "scoreInfo",
        "type": "string",
        "maxLength": 256,
        "desc": "rating of product"
      },
      {
        "no": 23,
        "name": "NAVER Shopping Category Name 1",
        "type": "string",
        "maxLength": 256,
        "desc": "Category Name 1"
      },
      {
        "no": 24,
        "name": "NAVER Shopping Category Name 2",
        "type": "string",
        "maxLength": 256,
        "desc": "Category Name 2"
      },
      {
        "no": 25,
        "name": "NAVER Shopping Category Name 3",
        "type": "string",
        "maxLength": 256,
        "desc": "Category Name 3"
      },
      {
        "no": 26,
        "name": "NAVER Shopping Category Name 4",
        "type": "string",
        "maxLength": 256,
        "desc": "Category Name 4"
      },
      {
        "no": 27,
        "name": "NAVER Shopping Category ID 1",
        "type": "string",
        "maxLength": 256,
        "desc": "Category ID 1"
      },
      {
        "no": 28,
        "name": "NAVER Shopping Category ID 2",
        "type": "string",
        "maxLength": 256,
        "desc": "Category ID 2"
      },
      {
        "no": 29,
        "name": "NAVER Shopping Category ID 3",
        "type": "string",
        "maxLength": 256,
        "desc": "Category ID 3"
      },
      {
        "no": 30,
        "name": "NAVER Shopping Category ID 4",
        "type": "string",
        "maxLength": 256,
        "desc": "Category ID 4"
      }
    ]
  },
  "AdQi": {
    "key": "AdQi",
    "title": "Shopping Ad Quality index Master",
    "fields": [
      {
        "no": 1,
        "name": "Customer ID",
        "type": "int",
        "maxLength": null,
        "desc": "Customer ID"
      },
      {
        "no": 2,
        "name": "Ad ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Ad ID"
      },
      {
        "no": 3,
        "name": "Quality Index",
        "type": "int",
        "maxLength": null,
        "desc": "1 to 7"
      }
    ]
  },
  "ProductGroup": {
    "key": "ProductGroup",
    "title": "Shopping Brand Product Group Master",
    "fields": [
      {
        "no": 1,
        "name": "Customer ID",
        "type": "int",
        "maxLength": null,
        "desc": "Customer ID"
      },
      {
        "no": 2,
        "name": "Product group ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Product Group ID"
      },
      {
        "no": 3,
        "name": "Business channel ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Business Channel ID"
      },
      {
        "no": 4,
        "name": "Name",
        "type": "string",
        "maxLength": 256,
        "desc": "Product Group Name"
      },
      {
        "no": 5,
        "name": "Registration method",
        "type": "int",
        "maxLength": null,
        "desc": "method of registering a product group. - 1 : All Products. - 2: each product or categories"
      },
      {
        "no": 6,
        "name": "Registered product type",
        "type": "int",
        "maxLength": null,
        "desc": "Registered product type - 1 : general product - 2:catalog type product"
      },
      {
        "no": 7,
        "name": "Attribute",
        "type": "string(json)",
        "maxLength": 4000,
        "desc": "detailed config. ex) { \"productNvmids\": [\"nv_mid1\", \"nv_mid2\", \"nv_mid3\",....], \"excludeNvmids\": [\"nv_mid4\", \"nv_mid5\", \"nv_mid6\",....] } - productNvmids : Product exposure priority. The priority is high from the left. - excludeNvmids : list of excluded products. It can only exist if the product registration method is all products."
      },
      {
        "no": 8,
        "name": "regTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which information was created(ISO8601)"
      },
      {
        "no": 9,
        "name": "delTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which the campaign was deleted(ISO8601)"
      }
    ]
  },
  "ProductGroupRel": {
    "key": "ProductGroupRel",
    "title": "Shopping Brand Product Group Relation Master",
    "fields": [
      {
        "no": 1,
        "name": "Customer ID",
        "type": "int",
        "maxLength": null,
        "desc": "Customer ID"
      },
      {
        "no": 2,
        "name": "Product Group Relation ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Product Group Relation ID"
      },
      {
        "no": 3,
        "name": "Product Group ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Product Group ID"
      },
      {
        "no": 4,
        "name": "AD Group ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Ad Group ID"
      },
      {
        "no": 5,
        "name": "regTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which information was created(ISO8601)"
      },
      {
        "no": 6,
        "name": "delTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which the campaign was deleted(ISO8601)"
      }
    ]
  },
  "Criterion": {
    "key": "Criterion",
    "title": "Criterion Master",
    "fields": [
      {
        "no": 1,
        "name": "Customer ID",
        "type": "int",
        "maxLength": null,
        "desc": "Customer ID"
      },
      {
        "no": 2,
        "name": "Dictionary Code",
        "type": "string",
        "maxLength": 31,
        "desc": "[Referral guidelines for dictionary code.](https://github.com/naver/searchad-apidoc/blob/gh-pages/_posts/2022-04-26-release-note.md)"
      },
      {
        "no": 3,
        "name": "Type",
        "type": "string",
        "maxLength": 10,
        "desc": "Criterion type 'SD', 'AG', 'GN', 'RL', 'RP', 'AD'"
      },
      {
        "no": 4,
        "name": "Owner ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Ad Group ID"
      },
      {
        "no": 5,
        "name": "Bid Weight",
        "type": "int",
        "maxLength": null,
        "desc": "Percentage."
      },
      {
        "no": 6,
        "name": "Negative",
        "type": "int",
        "maxLength": null,
        "desc": "exposure on/off. - 0 : including - 1 : excluding"
      },
      {
        "no": 7,
        "name": "ON/OFF",
        "type": "int",
        "maxLength": null,
        "desc": "enable criterion - 1 : on - 0 : off"
      },
      {
        "no": 8,
        "name": "Additional Info",
        "type": "string(json)",
        "maxLength": 1000,
        "desc": "Criterion value only if the type is `RP`, Latitude, Longitude, and Radius values are provided."
      },
      {
        "no": 9,
        "name": "Reg. Time",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which information was created(ISO8601)"
      },
      {
        "no": 10,
        "name": "Del. Time",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which the campaign was deleted(ISO8601)"
      }
    ]
  },
  "SharedBudget": {
    "key": "SharedBudget",
    "title": "Shared budget Master",
    "fields": [
      {
        "no": 1,
        "name": "Customer ID",
        "type": "int",
        "maxLength": null,
        "desc": "Customer ID"
      },
      {
        "no": 2,
        "name": "Shared Budget ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Share Budget ID"
      },
      {
        "no": 3,
        "name": "Name",
        "type": "string",
        "maxLength": 256,
        "desc": "name of the shared budget which can be set by the user."
      },
      {
        "no": 4,
        "name": "Daily Budget",
        "type": "int",
        "maxLength": null,
        "desc": "daily budget. Korean Won(KRW)"
      },
      {
        "no": 5,
        "name": "Delivery Method",
        "type": "int",
        "maxLength": null,
        "desc": "for compatibility, not used."
      },
      {
        "no": 6,
        "name": "Owner Type",
        "type": "int",
        "maxLength": null,
        "desc": "unit to which the shared budget is used. - 1: Campaign - 2: AdGroup"
      },
      {
        "no": 7,
        "name": "Reg. Time",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which information was created(ISO8601)"
      },
      {
        "no": 8,
        "name": "Del. Time",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which the campaign was deleted(ISO8601)"
      },
      {
        "no": 9,
        "name": "Expanded Search Budget Ratio",
        "type": "int",
        "maxLength": null,
        "desc": "percent, from 1 to 100"
      }
    ]
  },
  "BrandBannerAd": {
    "key": "BrandBannerAd",
    "title": "Shopping Brand Banner Ad Master",
    "fields": [
      {
        "no": 1,
        "name": "Customer ID",
        "type": "int",
        "maxLength": null,
        "desc": "Customer ID"
      },
      {
        "no": 2,
        "name": "Ad Group ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Ad Group ID"
      },
      {
        "no": 3,
        "name": "Ad ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Ad Creative ID"
      },
      {
        "no": 4,
        "name": "Ad Creative Inspect Status",
        "type": "int",
        "maxLength": null,
        "desc": "- 10: UNDER_REVIEW - 20: APPROVED - 30: LIMITED_APPROVED - 40: PENDING"
      },
      {
        "no": 5,
        "name": "ON/OFF",
        "type": "int",
        "maxLength": null,
        "desc": "- 0: ON - 1: OFF"
      },
      {
        "no": 6,
        "name": "Headlin",
        "type": "string",
        "maxLength": 256,
        "desc": "Head line text."
      },
      {
        "no": 7,
        "name": "description",
        "type": "string",
        "maxLength": 256,
        "desc": "description text."
      },
      {
        "no": 8,
        "name": "Logo image path",
        "type": "string",
        "maxLength": 256,
        "desc": "relative path of logo image"
      },
      {
        "no": 9,
        "name": "Link URL",
        "type": "string",
        "maxLength": 256,
        "desc": "Link url"
      },
      {
        "no": 10,
        "name": "thumnail Image path",
        "type": "string",
        "maxLength": 256,
        "desc": "relative path of thumnail image"
      },
      {
        "no": 11,
        "name": "regTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which information was created(ISO8601)"
      },
      {
        "no": 12,
        "name": "delTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which the campaign was deleted(ISO8601)"
      }
    ]
  },
  "BrandThumbnailAd": {
    "key": "BrandThumbnailAd",
    "title": "Shopping Brand Thumbnail Ad Master",
    "fields": [
      {
        "no": 1,
        "name": "Customer ID",
        "type": "int",
        "maxLength": null,
        "desc": "Customer ID"
      },
      {
        "no": 2,
        "name": "Ad Group ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Ad Group ID"
      },
      {
        "no": 3,
        "name": "Ad ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Ad Creative ID"
      },
      {
        "no": 4,
        "name": "Ad Creative Inspect Status",
        "type": "int",
        "maxLength": null,
        "desc": "- 10: UNDER_REVIEW - 20: APPROVED - 30: LIMITED_APPROVED - 40: PENDING"
      },
      {
        "no": 5,
        "name": "ON/OFF",
        "type": "int",
        "maxLength": null,
        "desc": "- 0: ON - 1: OFF"
      },
      {
        "no": 6,
        "name": "Headline",
        "type": "string",
        "maxLength": 256,
        "desc": "Head line text."
      },
      {
        "no": 7,
        "name": "description",
        "type": "string",
        "maxLength": 256,
        "desc": "description text."
      },
      {
        "no": 8,
        "name": "extra Description",
        "type": "string",
        "maxLength": 256,
        "desc": "extra description text."
      },
      {
        "no": 9,
        "name": "Logo image path",
        "type": "string",
        "maxLength": 256,
        "desc": "relative path of logo image"
      },
      {
        "no": 10,
        "name": "Link URL",
        "type": "string",
        "maxLength": 256,
        "desc": "Link url"
      },
      {
        "no": 11,
        "name": "thumnail Image path",
        "type": "string",
        "maxLength": 256,
        "desc": "relative path of thumnail image"
      },
      {
        "no": 12,
        "name": "regTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which information was created(ISO8601)"
      },
      {
        "no": 13,
        "name": "delTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which the campaign was deleted(ISO8601)"
      }
    ]
  },
  "Asset": {
    "key": "Asset",
    "title": "Powerlink Asset Master",
    "fields": [
      {
        "no": 1,
        "name": "Customer ID",
        "type": "int",
        "maxLength": null,
        "desc": "Customer ID"
      },
      {
        "no": 2,
        "name": "Asset ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Asset ID"
      },
      {
        "no": 3,
        "name": "Asset Type",
        "type": "int",
        "maxLength": null,
        "desc": "1: TEXT Asset"
      },
      {
        "no": 4,
        "name": "Asset Inspect Status",
        "type": "int",
        "maxLength": null,
        "desc": "10: UNDER_REVIEW 20: APPROVED 30: LIMITED_APPROVED 40: PENDING"
      },
      {
        "no": 5,
        "name": "Asset Data",
        "type": "string",
        "maxLength": 4000,
        "desc": "Contains the content of the asset. json format. Please refer to the link below for detailed specifications. https://naver.github.io/searchad-apidoc/#/release-notes [2024-03-20] ASSET item in Release Note"
      },
      {
        "no": 6,
        "name": "regTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which information was created(ISO8601)"
      },
      {
        "no": 7,
        "name": "delTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which information was deleted(ISO8601)"
      }
    ]
  },
  "AdAssetLink": {
    "key": "AdAssetLink",
    "title": "Powerlink Responsive Ad AssetLink Master",
    "fields": [
      {
        "no": 1,
        "name": "Customer ID",
        "type": "int",
        "maxLength": null,
        "desc": "Customer ID"
      },
      {
        "no": 2,
        "name": "Asset Link ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Asset Link ID"
      },
      {
        "no": 3,
        "name": "Asset ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Asset ID"
      },
      {
        "no": 4,
        "name": "Ad ID",
        "type": "string",
        "maxLength": 31,
        "desc": "AD ID"
      },
      {
        "no": 5,
        "name": "Link Type",
        "type": "int",
        "maxLength": null,
        "desc": "The type indicates how the asset is used in the material. 1: Headline 2: Description"
      },
      {
        "no": 6,
        "name": "Pin",
        "type": "string",
        "maxLength": 10,
        "desc": "Indicates the location where the advertisement appears, as set by the customer. 1 means it is displayed in the first position and 2 means it is displayed in the second position."
      },
      {
        "no": 7,
        "name": "regTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which information was created(ISO8601)"
      },
      {
        "no": 8,
        "name": "delTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which information was deleted(ISO8601)"
      }
    ]
  },
  "RsaAd": {
    "key": "RsaAd",
    "title": "Powerlink Responsive Ad Master",
    "fields": [
      {
        "no": 1,
        "name": "Customer ID",
        "type": "int",
        "maxLength": null,
        "desc": "Customer ID"
      },
      {
        "no": 2,
        "name": "Ad Group ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Ad Group ID"
      },
      {
        "no": 3,
        "name": "Ad ID",
        "type": "string",
        "maxLength": 31,
        "desc": "RSA Ad Creative ID"
      },
      {
        "no": 4,
        "name": "Ad Creative Inspect Status",
        "type": "int",
        "maxLength": null,
        "desc": "10: UNDER_REVIEW 20: APPROVED 30: LIMITED_APPROVED 40: PENDING"
      },
      {
        "no": 5,
        "name": "Landing URL(PC)",
        "type": "string",
        "maxLength": 1024,
        "desc": "Ad landing URL in PC Media(RFC 1738)"
      },
      {
        "no": 6,
        "name": "Landing URL(Mobile)",
        "type": "string",
        "maxLength": 1024,
        "desc": "Ad landing URL in mobile Media(RFC 1738)"
      },
      {
        "no": 7,
        "name": "On/Off",
        "type": "int",
        "maxLength": null,
        "desc": "0: ON 1: OFF"
      },
      {
        "no": 8,
        "name": "regTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which information was created(ISO8601)"
      },
      {
        "no": 9,
        "name": "delTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which information was deleted(ISO8601)"
      }
    ]
  },
  "HospitalAd": {
    "key": "HospitalAd",
    "title": "Powerlink Hospitals&Clinics ad Master",
    "fields": [
      {
        "no": 1,
        "name": "Customer ID",
        "type": "int",
        "maxLength": null,
        "desc": "Customer ID"
      },
      {
        "no": 2,
        "name": "Ad Group ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Ad Group ID"
      },
      {
        "no": 3,
        "name": "Ad ID",
        "type": "string",
        "maxLength": 31,
        "desc": "Ad Creative ID"
      },
      {
        "no": 4,
        "name": "Ad Creative Inspect Status",
        "type": "int",
        "maxLength": null,
        "desc": "- 10: UNDER_REVIEW - 20: APPROVED - 30: LIMITED_APPROVED - 40: PENDING"
      },
      {
        "no": 5,
        "name": "ON/OFF",
        "type": "int",
        "maxLength": null,
        "desc": "- 0: ON - 1: OFF"
      },
      {
        "no": 6,
        "name": "Landing URL(PC)",
        "type": "string",
        "maxLength": 1024,
        "desc": "Landing URL (PC)"
      },
      {
        "no": 7,
        "name": "Landing URL(Mobile)",
        "type": "string",
        "maxLength": 1024,
        "desc": "Landing URL (Mobile)"
      },
      {
        "no": 8,
        "name": "Subject",
        "type": "string",
        "maxLength": null,
        "desc": "subject text"
      },
      {
        "no": 9,
        "name": "Description",
        "type": "string",
        "maxLength": null,
        "desc": "description text"
      },
      {
        "no": 10,
        "name": "tags",
        "type": "string",
        "maxLength": null,
        "desc": "tags It is provided in the order of registration, separated by commas(,), and fixed."
      },
      {
        "no": 11,
        "name": "image extension status",
        "type": "int",
        "maxLength": null,
        "desc": "Image extension usage status - 0 : not used - 1 :used"
      },
      {
        "no": 12,
        "name": "MedicalNo",
        "type": "string",
        "maxLength": null,
        "desc": "Basic type Medical No"
      },
      {
        "no": 13,
        "name": "regTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which information was created(ISO8601)"
      },
      {
        "no": 14,
        "name": "delTm",
        "type": "date",
        "maxLength": null,
        "desc": "The time at which the campaign was deleted(ISO8601)"
      }
    ]
  }
};
