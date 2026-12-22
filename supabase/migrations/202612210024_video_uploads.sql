begin;
-- Allow typical iPhone MOV video files and larger videos on the existing free storage tier.
-- The bucket stays private and its object policies remain unchanged.
update storage.buckets set file_size_limit=50000000,
 allowed_mime_types=case when 'video/quicktime'=any(allowed_mime_types) then allowed_mime_types else array_append(allowed_mime_types,'video/quicktime') end
 where id='relay-media' and public=false;
commit;
