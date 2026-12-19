do $$ begin
 if not exists (select 1 from vault.secrets where name='lustosao_pii_key_v1') then
  perform vault.create_secret(encode(extensions.gen_random_bytes(32),'hex'),'lustosao_pii_key_v1','Chave de criptografia de dados pessoais Lustosao');
 end if;
end $$;
create or replace function public.lustosao_private_fields(p_rows jsonb,p_fields text[],p_encrypt boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare secret_key text; row_data jsonb; field_name text; field_value jsonb; raw_value text;
 output jsonb := '[]'::jsonb; is_array boolean := jsonb_typeof(p_rows)='array';
begin
 select decrypted_secret into strict secret_key from vault.decrypted_secrets where name='lustosao_pii_key_v1';
 for row_data in select value from jsonb_array_elements(case when is_array then p_rows else jsonb_build_array(p_rows) end) loop
  foreach field_name in array p_fields loop
   field_value := row_data -> field_name;
   if field_value is null or field_value='null'::jsonb then continue; end if;
   if p_encrypt then
    row_data := jsonb_set(row_data,array[field_name],to_jsonb('lxenc1:' || encode(extensions.pgp_sym_encrypt(field_value::text,secret_key,'cipher-algo=aes256'),'base64')));
   elsif jsonb_typeof(field_value)='string' then
    raw_value := field_value #>> '{}';
    if left(raw_value,7)='lxenc1:' then
     row_data := jsonb_set(row_data,array[field_name],extensions.pgp_sym_decrypt(decode(substr(raw_value,8),'base64'),secret_key)::jsonb);
    end if;
   end if;
  end loop;
  output := output || jsonb_build_array(row_data);
 end loop;
 return case when is_array then output else output->0 end;
end $$;
revoke all on function public.lustosao_private_fields(jsonb,text[],boolean) from public,anon,authenticated;
grant execute on function public.lustosao_private_fields(jsonb,text[],boolean) to service_role;